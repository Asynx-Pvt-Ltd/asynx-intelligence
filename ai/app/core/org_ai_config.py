"""Service layer for per-organization AI credentials, resolution, and live testing."""

import asyncio
import ipaddress
import json
import logging
import socket
import time
from dataclasses import dataclass
from typing import Literal, Optional, Tuple
from urllib.parse import urlparse

import httpx
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.crypto import decrypt_secret, encrypt_secret, mask_secret
from app.core.exceptions import InvalidInputError
from app.core.rate_limit import get_sandbox_usage
from app.models.org_config import OrganizationAIConfig
from app.schemas.org_config import (
    AvailableProvidersSchema,
    OrgAIConfigResponse,
    OrgAIConfigTestRequest,
    OrgAIConfigTestResponse,
    OrgAIConfigUpdate,
    OrgCustomEndpointResponse,
    OrgEndpointModelsRequest,
    OrgEndpointModelsResponse,
    SandboxUsageSchema,
    validate_endpoint_url,
    validate_ip_address,
)

logger = logging.getLogger(__name__)

_SECRET_FIELD_MAP: Tuple[Tuple[str, str, str], ...] = (
    ("openai_api_key", "openai_api_key_encrypted", "openai_api_key_mask"),
    ("anthropic_api_key", "anthropic_api_key_encrypted", "anthropic_api_key_mask"),
    ("xai_api_key", "xai_api_key_encrypted", "xai_api_key_mask"),
    ("private_llm_api_key", "private_llm_api_key_encrypted", "private_llm_api_key_mask"),
)

_PLAIN_FIELD_NAMES: Tuple[str, ...] = (
    "openai_model",
    "anthropic_base_url",
    "anthropic_model",
    "xai_model",
    "private_llm_base_url",
    "private_llm_model",
    "embedding_provider",
    "private_embedding_base_url",
    "private_embedding_model",
    "default_model",
)


def _dedupe_models(items: list[str]) -> list[str]:
    """Trim and deduplicate model IDs while preserving order."""
    seen: set[str] = set()
    models: list[str] = []
    for item in items:
        cleaned = item.strip()
        if cleaned and cleaned not in seen:
            seen.add(cleaned)
            models.append(cleaned)
    return models


def parse_model_ids(raw: Optional[str]) -> list[str]:
    """Split comma/newline-delimited model IDs into deduplicated trimmed strings."""
    if not raw:
        return []
    return _dedupe_models(raw.replace("\n", ",").split(","))


def _normalize_model_list(raw_models: object) -> list[str]:
    """Normalize a stored list or delimited string of model IDs."""
    if isinstance(raw_models, list):
        return _dedupe_models([item for item in raw_models if isinstance(item, str)])
    if isinstance(raw_models, str):
        return parse_model_ids(raw_models)
    return []


def _read_stored_custom_endpoints(config: Optional[OrganizationAIConfig]) -> list[dict]:
    """Read custom endpoints from ``custom_endpoints_json`` or legacy ``private_llm_*`` columns."""
    if config is None:
        return []

    if config.custom_endpoints_json is not None:
        try:
            parsed = json.loads(config.custom_endpoints_json)
        except (TypeError, ValueError):
            logger.warning("Failed to parse stored custom_endpoints_json")
            return []
        if not isinstance(parsed, list):
            return []

        endpoints: list[dict] = []
        for item in parsed:
            if not isinstance(item, dict):
                continue
            ep_id = str(item.get("id") or "").strip()
            base_url = str(item.get("base_url") or "").strip()
            models = _normalize_model_list(item.get("models"))
            if not ep_id or not base_url or not models:
                continue
            raw_name = item.get("name")
            name = str(raw_name).strip() or None if raw_name is not None else None
            endpoints.append(
                {
                    "id": ep_id,
                    "name": name,
                    "base_url": base_url,
                    "api_key_encrypted": item.get("api_key_encrypted") or None,
                    "api_key_mask": item.get("api_key_mask") or None,
                    "models": models,
                }
            )
        return endpoints

    if config.private_llm_base_url and config.private_llm_model:
        models = parse_model_ids(config.private_llm_model)
        if not models:
            return []
        return [
            {
                "id": "default",
                "name": "Custom Endpoint",
                "base_url": config.private_llm_base_url,
                "api_key_encrypted": config.private_llm_api_key_encrypted,
                "api_key_mask": config.private_llm_api_key_mask,
                "models": models,
            }
        ]

    return []


@dataclass(frozen=True)
class ResolvedCustomEndpoint:
    """Resolved runtime credentials and models for a custom/private endpoint."""

    id: str
    name: Optional[str]
    base_url: str
    api_key: Optional[str]
    models: Tuple[str, ...]


@dataclass(frozen=True)
class OrgResolvedCredentials:
    """Resolved runtime AI credentials and mode for a specific organization."""

    org_id: str
    is_sandbox: bool

    openai_api_key: Optional[str] = None
    openai_model: Optional[str] = None
    anthropic_api_key: Optional[str] = None
    anthropic_base_url: Optional[str] = None
    anthropic_model: Optional[str] = None
    xai_api_key: Optional[str] = None
    xai_model: Optional[str] = None

    private_llm_base_url: Optional[str] = None
    private_llm_api_key: Optional[str] = None
    private_llm_model: Optional[str] = None
    custom_endpoints: Tuple[ResolvedCustomEndpoint, ...] = ()

    embedding_provider: Literal["openai", "private"] = "openai"
    embedding_openai_api_key: Optional[str] = None
    private_embedding_base_url: Optional[str] = None
    private_embedding_api_key: Optional[str] = None
    private_embedding_model: str = "nomic-embed-text"

    default_model: Optional[str] = None


def _safe_decrypt(ciphertext: Optional[str]) -> Optional[str]:
    """Decrypt a stored secret, returning None if absent or invalid."""
    if not ciphertext:
        return None
    try:
        value = decrypt_secret(ciphertext)
        return value if value else None
    except Exception:
        logger.warning("Failed to decrypt stored organization secret")
        return None


def _redact_secret(text: str, secret: Optional[str]) -> str:
    """Ensure a secret value never appears in error messages."""
    if secret and secret in text:
        return text.replace(secret, "***")
    return text


def redact_credentials(
    text: str,
    creds: Optional[OrgResolvedCredentials],
) -> str:
    """Scrub all active organization or platform API keys from an outbound error string."""
    if not text or creds is None:
        return text
    sanitized = text
    for secret in (
        creds.openai_api_key,
        creds.anthropic_api_key,
        creds.xai_api_key,
        creds.private_llm_api_key,
        creds.embedding_openai_api_key,
        creds.private_embedding_api_key,
        *(ep.api_key for ep in creds.custom_endpoints),
    ):
        sanitized = _redact_secret(sanitized, secret)
    return sanitized


def get_org_ai_config(db: Session, org_id: str) -> Optional[OrganizationAIConfig]:
    """Return the OrganizationAIConfig row for ``org_id``, if any."""
    return (
        db.query(OrganizationAIConfig)
        .filter(OrganizationAIConfig.org_id == org_id)
        .first()
    )


def _has_byok_or_private(config: Optional[OrganizationAIConfig]) -> bool:
    """Return True if the org has at least one BYOK key or complete private LLM config."""
    if config is None:
        return False
    return any(
        (
            bool(config.openai_api_key_encrypted),
            bool(config.anthropic_api_key_encrypted),
            bool(config.xai_api_key_encrypted),
            bool(config.private_llm_base_url and config.private_llm_model),
            bool(_read_stored_custom_endpoints(config)),
        )
    )


def resolve_org_credentials(db: Session, org_id: str) -> OrgResolvedCredentials:
    """Resolve effective LLM and embedding credentials for an organization."""
    config = get_org_ai_config(db, org_id)

    if not _has_byok_or_private(config):
        return OrgResolvedCredentials(
            org_id=org_id,
            is_sandbox=True,
            openai_api_key=settings.OPENAI_API_KEY,
            anthropic_api_key=settings.ANTHROPIC_API_KEY,
            anthropic_base_url=settings.ANTHROPIC_BASE_URL,
            xai_api_key=settings.XAI_API_KEY,
            private_llm_base_url=settings.PRIVATE_LLM_BASE_URL,
            private_llm_api_key=settings.PRIVATE_LLM_API_KEY,
            private_llm_model=settings.PRIVATE_LLM_MODEL,
            embedding_provider=settings.EMBEDDING_PROVIDER,
            embedding_openai_api_key=settings.OPENAI_API_KEY,
            private_embedding_base_url=(
                settings.PRIVATE_EMBEDDING_BASE_URL or settings.PRIVATE_LLM_BASE_URL
            ),
            private_embedding_api_key=settings.PRIVATE_LLM_API_KEY,
            private_embedding_model=settings.PRIVATE_EMBEDDING_MODEL,
            default_model=(config.default_model if config else None)
            or settings.SANDBOX_DEFAULT_MODEL,
        )

    assert config is not None
    openai_key = _safe_decrypt(config.openai_api_key_encrypted)
    anthropic_key = _safe_decrypt(config.anthropic_api_key_encrypted)
    xai_key = _safe_decrypt(config.xai_api_key_encrypted)
    private_llm_key = _safe_decrypt(config.private_llm_api_key_encrypted)

    stored_endpoints = _read_stored_custom_endpoints(config)
    resolved_endpoints = tuple(
        ResolvedCustomEndpoint(
            id=ep["id"],
            name=ep["name"],
            base_url=ep["base_url"],
            api_key=_safe_decrypt(ep.get("api_key_encrypted")) or "local",
            models=tuple(ep["models"]),
        )
        for ep in stored_endpoints
    )
    first_ep = resolved_endpoints[0] if resolved_endpoints else None
    effective_private_url = (
        first_ep.base_url if first_ep is not None else config.private_llm_base_url
    )
    effective_private_key = (
        first_ep.api_key
        if first_ep is not None
        else (private_llm_key or ("local" if config.private_llm_base_url else None))
    )
    effective_private_model = (
        ", ".join(first_ep.models) if first_ep is not None else config.private_llm_model
    )

    use_private_embed = config.embedding_provider == "private" or (
        bool(config.private_embedding_base_url)
        and config.embedding_provider != "openai"
    )

    if use_private_embed:
        emb_provider: Literal["openai", "private"] = "private"
        emb_openai_key: Optional[str] = None
        emb_private_url = config.private_embedding_base_url or effective_private_url
        emb_private_key = effective_private_key or ("local" if emb_private_url else None)
        emb_private_model = (
            config.private_embedding_model or settings.PRIVATE_EMBEDDING_MODEL
        )
    else:
        emb_provider = "openai"
        emb_openai_key = openai_key
        emb_private_url = None
        emb_private_key = None
        emb_private_model = (
            config.private_embedding_model or settings.PRIVATE_EMBEDDING_MODEL
        )

    return OrgResolvedCredentials(
        org_id=org_id,
        is_sandbox=False,
        openai_api_key=openai_key,
        openai_model=config.openai_model,
        anthropic_api_key=anthropic_key,
        anthropic_base_url=config.anthropic_base_url,
        anthropic_model=config.anthropic_model,
        xai_api_key=xai_key,
        xai_model=config.xai_model,
        private_llm_base_url=effective_private_url,
        private_llm_api_key=effective_private_key,
        private_llm_model=effective_private_model,
        custom_endpoints=resolved_endpoints,
        embedding_provider=emb_provider,
        embedding_openai_api_key=emb_openai_key,
        private_embedding_base_url=emb_private_url,
        private_embedding_api_key=emb_private_key,
        private_embedding_model=emb_private_model,
        default_model=config.default_model,
    )


def _apply_tri_state_secret(
    record: OrganizationAIConfig,
    encrypted_column: str,
    mask_column: str,
    value: Optional[str],
) -> None:
    """Apply tri-state secret update: None=keep, ''=clear, non-empty=encrypt + write-only mask."""
    if value is None:
        return
    trimmed = value.strip()
    setattr(record, encrypted_column, encrypt_secret(trimmed) if trimmed else None)
    setattr(record, mask_column, mask_secret(trimmed) if trimmed else None)


def _apply_tri_state_string(
    record: OrganizationAIConfig,
    column_name: str,
    value: Optional[str],
) -> None:
    """Apply tri-state string update: None=keep, ''=clear, non-empty=store."""
    if value is None:
        return
    trimmed = value.strip()
    setattr(record, column_name, trimmed if trimmed else None)


def upsert_org_ai_config(
    db: Session,
    org_id: str,
    user_id: str,
    payload: OrgAIConfigUpdate,
) -> OrganizationAIConfig:
    """Create or update an organization's encrypted AI config using tri-state semantics."""
    record = get_org_ai_config(db, org_id)
    prev_custom_endpoints = (
        {ep["id"]: ep for ep in _read_stored_custom_endpoints(record)}
        if record is not None
        else {}
    )
    if record is None:
        record = OrganizationAIConfig(org_id=org_id)
        db.add(record)

    for input_field, encrypted_column, mask_column in _SECRET_FIELD_MAP:
        _apply_tri_state_secret(
            record,
            encrypted_column,
            mask_column,
            getattr(payload, input_field),
        )

    for field_name in _PLAIN_FIELD_NAMES:
        _apply_tri_state_string(record, field_name, getattr(payload, field_name))

    if payload.custom_endpoints is not None:
        existing_by_id = prev_custom_endpoints
        serialized_endpoints: list[dict] = []
        for ep in payload.custom_endpoints:
            prev = existing_by_id.get(ep.id)
            if ep.api_key is None:
                encrypted_key = prev.get("api_key_encrypted") if prev else None
                masked_key = prev.get("api_key_mask") if prev else None
            else:
                trimmed_key = ep.api_key.strip()
                encrypted_key = encrypt_secret(trimmed_key) if trimmed_key else None
                masked_key = mask_secret(trimmed_key) if trimmed_key else None

            serialized_endpoints.append(
                {
                    "id": ep.id,
                    "name": ep.name,
                    "base_url": ep.base_url,
                    "api_key_encrypted": encrypted_key,
                    "api_key_mask": masked_key,
                    "models": list(ep.models),
                }
            )

        record.custom_endpoints_json = json.dumps(serialized_endpoints)
        if serialized_endpoints:
            first = serialized_endpoints[0]
            record.private_llm_base_url = first["base_url"]
            record.private_llm_api_key_encrypted = first["api_key_encrypted"]
            record.private_llm_api_key_mask = first["api_key_mask"]
            record.private_llm_model = ", ".join(first["models"])
        else:
            record.private_llm_base_url = None
            record.private_llm_api_key_encrypted = None
            record.private_llm_api_key_mask = None
            record.private_llm_model = None

    if payload.default_model is None and record.default_model:
        active_models: list[str] = []
        if record.openai_api_key_encrypted:
            active_models.extend(parse_model_ids(record.openai_model))
        if record.anthropic_api_key_encrypted:
            active_models.extend(parse_model_ids(record.anthropic_model))
        if record.xai_api_key_encrypted:
            active_models.extend(parse_model_ids(record.xai_model))
        for ep in _read_stored_custom_endpoints(record):
            active_models.extend(ep["models"])
        if active_models and record.default_model not in active_models:
            record.default_model = active_models[0]
        elif not _has_byok_or_private(record):
            record.default_model = None

    record.updated_by = user_id
    db.commit()
    db.refresh(record)
    return record


def delete_org_ai_config(db: Session, org_id: str) -> bool:
    """Delete an organization's AI config, reverting the org to Sandbox mode."""
    record = get_org_ai_config(db, org_id)
    if record is None:
        return False
    db.delete(record)
    db.commit()
    return True


def build_org_config_response(
    db: Session,
    org_id: str,
    include_masks: bool = True,
    is_admin: Optional[bool] = None,
) -> OrgAIConfigResponse:
    """Build a safe API response for an organization's AI config without exposing secrets."""
    config = get_org_ai_config(db, org_id)
    is_sandbox = not _has_byok_or_private(config)
    resolved_is_admin = is_admin if is_admin is not None else include_masks
    usage = SandboxUsageSchema(**get_sandbox_usage(db, org_id))

    if config is None:
        sandbox_available = AvailableProvidersSchema(
            openai=bool(settings.OPENAI_API_KEY),
            anthropic=bool(settings.ANTHROPIC_API_KEY),
            xai=bool(settings.XAI_API_KEY),
            private=bool(settings.PRIVATE_LLM_BASE_URL and settings.PRIVATE_LLM_MODEL),
            private_embedding=settings.EMBEDDING_PROVIDER == "private"
            and bool(settings.PRIVATE_EMBEDDING_BASE_URL or settings.PRIVATE_LLM_BASE_URL),
        )
        return OrgAIConfigResponse(
            org_id=org_id,
            is_admin=resolved_is_admin,
            is_sandbox=True,
            available_providers=sandbox_available,
            sandbox_usage=usage,
        )

    has_openai = bool(config.openai_api_key_encrypted)
    has_anthropic = bool(config.anthropic_api_key_encrypted)
    has_xai = bool(config.xai_api_key_encrypted)
    has_private_key = bool(config.private_llm_api_key_encrypted)
    stored_endpoints = _read_stored_custom_endpoints(config)

    emb_provider: Optional[Literal["openai", "private"]] = None
    if config.embedding_provider in ("openai", "private"):
        emb_provider = config.embedding_provider  # type: ignore[assignment]

    if is_sandbox:
        available_providers = AvailableProvidersSchema(
            openai=bool(settings.OPENAI_API_KEY),
            anthropic=bool(settings.ANTHROPIC_API_KEY),
            xai=bool(settings.XAI_API_KEY),
            private=bool(settings.PRIVATE_LLM_BASE_URL and settings.PRIVATE_LLM_MODEL),
            private_embedding=settings.EMBEDDING_PROVIDER == "private"
            and bool(settings.PRIVATE_EMBEDDING_BASE_URL or settings.PRIVATE_LLM_BASE_URL),
        )
    else:
        available_providers = AvailableProvidersSchema(
            openai=has_openai,
            anthropic=has_anthropic,
            xai=has_xai,
            private=bool(stored_endpoints),
            private_embedding=emb_provider == "private"
            and bool(
                config.private_embedding_base_url
                or config.private_llm_base_url
                or stored_endpoints
            ),
        )

    def _public_mask(stored_mask: Optional[str], present: bool) -> Optional[str]:
        if not include_masks or not present:
            return None
        if not stored_mask:
            return "••••••••"
        # Enforce strict first-and-last character format even on pre-existing rows
        if "..." in stored_mask and len(stored_mask) >= 3:
            return f"{stored_mask[0]}••••••••{stored_mask[-1]}"
        return stored_mask

    custom_endpoint_responses = [
        OrgCustomEndpointResponse(
            id=ep["id"],
            name=ep.get("name"),
            base_url=ep["base_url"],
            models=list(ep["models"]),
            has_api_key=bool(ep.get("api_key_encrypted")),
            api_key_masked=_public_mask(
                ep.get("api_key_mask"), bool(ep.get("api_key_encrypted"))
            ),
        )
        for ep in stored_endpoints
    ]

    return OrgAIConfigResponse(
        org_id=org_id,
        is_admin=resolved_is_admin,
        is_sandbox=is_sandbox,
        available_providers=available_providers,
        has_openai_key=has_openai,
        openai_api_key_masked=_public_mask(config.openai_api_key_mask, has_openai),
        openai_model=config.openai_model,
        has_anthropic_key=has_anthropic,
        anthropic_api_key_masked=_public_mask(
            config.anthropic_api_key_mask, has_anthropic
        ),
        anthropic_base_url=config.anthropic_base_url,
        anthropic_model=config.anthropic_model,
        has_xai_key=has_xai,
        xai_api_key_masked=_public_mask(config.xai_api_key_mask, has_xai),
        xai_model=config.xai_model,
        has_private_llm_key=has_private_key,
        private_llm_api_key_masked=_public_mask(
            config.private_llm_api_key_mask, has_private_key
        ),
        private_llm_base_url=config.private_llm_base_url,
        private_llm_model=config.private_llm_model,
        custom_endpoints=custom_endpoint_responses,
        embedding_provider=emb_provider,
        private_embedding_base_url=config.private_embedding_base_url,
        private_embedding_model=config.private_embedding_model,
        default_model=config.default_model,
        updated_by=config.updated_by,
        updated_at=config.updated_at,
        sandbox_usage=usage,
    )


def _resolve_test_inputs(
    config: Optional[OrganizationAIConfig],
    payload: OrgAIConfigTestRequest,
) -> Tuple[Optional[str], Optional[str], Optional[str]]:
    """Resolve ``(api_key, base_url, model)`` for connection testing without platform fallbacks."""
    override_key = payload.api_key.strip() if payload.api_key and payload.api_key.strip() else None
    override_url = payload.base_url.rstrip("/") if payload.base_url else None
    override_model_list = parse_model_ids(payload.model)
    override_model = override_model_list[0] if override_model_list else None

    if payload.provider == "openai":
        saved_key = _safe_decrypt(config.openai_api_key_encrypted) if config else None
        saved_models = parse_model_ids(config.openai_model) if config else []
        return (
            override_key or saved_key,
            override_url or "https://api.openai.com/v1",
            override_model or (saved_models[0] if saved_models else None),
        )

    if payload.provider == "anthropic":
        saved_key = _safe_decrypt(config.anthropic_api_key_encrypted) if config else None
        saved_url = config.anthropic_base_url.rstrip("/") if config and config.anthropic_base_url else None
        saved_models = parse_model_ids(config.anthropic_model) if config else []
        return (
            override_key or saved_key,
            override_url or saved_url or "https://api.anthropic.com",
            override_model or (saved_models[0] if saved_models else None),
        )

    if payload.provider == "xai":
        saved_key = _safe_decrypt(config.xai_api_key_encrypted) if config else None
        saved_models = parse_model_ids(config.xai_model) if config else []
        return (
            override_key or saved_key,
            override_url or "https://api.x.ai/v1",
            override_model or (saved_models[0] if saved_models else None),
        )

    if payload.provider == "private":
        stored_endpoints = _read_stored_custom_endpoints(config)
        if payload.endpoint_id:
            matched_ep = next(
                (ep for ep in stored_endpoints if ep["id"] == payload.endpoint_id),
                None,
            )
            saved_key = (
                _safe_decrypt(matched_ep.get("api_key_encrypted"))
                if matched_ep
                else None
            )
            saved_url = (
                matched_ep["base_url"].rstrip("/")
                if matched_ep and matched_ep.get("base_url")
                else None
            )
            saved_models = list(matched_ep["models"]) if matched_ep else []
        elif stored_endpoints:
            first_ep = stored_endpoints[0]
            saved_key = _safe_decrypt(first_ep.get("api_key_encrypted"))
            saved_url = first_ep["base_url"].rstrip("/")
            saved_models = list(first_ep["models"])
        else:
            saved_key = (
                _safe_decrypt(config.private_llm_api_key_encrypted)
                if config
                else None
            )
            saved_url = (
                config.private_llm_base_url.rstrip("/")
                if config and config.private_llm_base_url
                else None
            )
            saved_models = parse_model_ids(config.private_llm_model) if config else []
        return (
            override_key or saved_key,
            override_url or saved_url,
            override_model or (saved_models[0] if saved_models else None),
        )

    # private_embedding
    stored_endpoints = _read_stored_custom_endpoints(config)
    fallback_ep = stored_endpoints[0] if stored_endpoints else None
    saved_key = (
        _safe_decrypt(config.private_llm_api_key_encrypted)
        if config and config.private_llm_api_key_encrypted
        else (
            _safe_decrypt(fallback_ep.get("api_key_encrypted"))
            if fallback_ep
            else None
        )
    )
    fallback_private_url = (
        config.private_llm_base_url
        if config and config.private_llm_base_url
        else (fallback_ep["base_url"] if fallback_ep else None)
    )
    raw_emb_url = (
        config.private_embedding_base_url if config else None
    ) or fallback_private_url
    saved_url = raw_emb_url.rstrip("/") if raw_emb_url else None
    saved_model = config.private_embedding_model if config else None
    return override_key or saved_key, override_url or saved_url, override_model or saved_model


async def verify_org_ai_update_before_save(
    db: Session,
    org_id: str,
    payload: OrgAIConfigUpdate,
) -> None:
    """Verify every newly added or modified provider/endpoint live before persisting."""
    existing = get_org_ai_config(db, org_id)

    def _next_plain(incoming: Optional[str], current: Optional[str]) -> Optional[str]:
        if incoming is None:
            return current
        trimmed = incoming.strip()
        return trimmed or None

    if payload.custom_endpoints is not None:
        seen_endpoint_ids: set[str] = set()
        seen_models: dict[str, str] = {}
        for ep in payload.custom_endpoints:
            if ep.id in seen_endpoint_ids:
                raise InvalidInputError(
                    f"Duplicate custom endpoint ID '{ep.id}'."
                )
            seen_endpoint_ids.add(ep.id)
            ep_label = ep.name or ep.id
            for model_id in ep.models:
                model_key = model_id.lower()
                if model_key in seen_models:
                    raise InvalidInputError(
                        f"Duplicate model ID '{model_id}' across custom endpoints ('{seen_models[model_key]}' and '{ep_label}'). Each model ID must be unique."
                    )
                seen_models[model_key] = ep_label

        next_private_url = (
            payload.custom_endpoints[0].base_url if payload.custom_endpoints else None
        )
        next_private_model = (
            ", ".join(payload.custom_endpoints[0].models)
            if payload.custom_endpoints
            else None
        )
    else:
        next_private_url = _next_plain(
            payload.private_llm_base_url,
            existing.private_llm_base_url if existing else None,
        )
        next_private_model = _next_plain(
            payload.private_llm_model,
            existing.private_llm_model if existing else None,
        )
        if next_private_url and not next_private_model:
            raise InvalidInputError(
                "Model ID is required whenever a Custom Endpoint Base URL is set."
            )
        if next_private_model and not next_private_url:
            raise InvalidInputError(
                "Base URL is required whenever a Custom Endpoint Model ID is set."
            )

    checks: list[OrgAIConfigTestRequest] = []

    openai_model_changed = (
        payload.openai_model is not None
        and payload.openai_model.strip()
        != ((existing.openai_model or "") if existing else "")
        and bool(payload.openai_model.strip())
    )
    has_active_openai_key = bool(
        (payload.openai_api_key and payload.openai_api_key.strip())
        or (
            existing
            and existing.openai_api_key_encrypted
            and payload.openai_api_key != ""
        )
    )
    if (payload.openai_api_key and payload.openai_api_key.strip()) or (
        openai_model_changed and has_active_openai_key
    ):
        checks.append(
            OrgAIConfigTestRequest(
                provider="openai",
                api_key=(
                    payload.openai_api_key.strip()
                    if payload.openai_api_key and payload.openai_api_key.strip()
                    else None
                ),
                model=_next_plain(
                    payload.openai_model,
                    existing.openai_model if existing else None,
                ),
            )
        )

    anthropic_model_changed = (
        payload.anthropic_model is not None
        and payload.anthropic_model.strip()
        != ((existing.anthropic_model or "") if existing else "")
        and bool(payload.anthropic_model.strip())
    )
    has_active_anthropic_key = bool(
        (payload.anthropic_api_key and payload.anthropic_api_key.strip())
        or (
            existing
            and existing.anthropic_api_key_encrypted
            and payload.anthropic_api_key != ""
        )
    )
    anthropic_changed = bool(
        (payload.anthropic_api_key and payload.anthropic_api_key.strip())
        or (
            payload.anthropic_base_url is not None
            and payload.anthropic_base_url.strip()
            != ((existing.anthropic_base_url or "") if existing else "")
            and payload.anthropic_base_url.strip()
        )
        or (anthropic_model_changed and has_active_anthropic_key)
    )
    if anthropic_changed:
        checks.append(
            OrgAIConfigTestRequest(
                provider="anthropic",
                api_key=(
                    payload.anthropic_api_key.strip()
                    if payload.anthropic_api_key and payload.anthropic_api_key.strip()
                    else None
                ),
                base_url=_next_plain(
                    payload.anthropic_base_url,
                    existing.anthropic_base_url if existing else None,
                ),
                model=_next_plain(
                    payload.anthropic_model,
                    existing.anthropic_model if existing else None,
                ),
            )
        )

    xai_model_changed = (
        payload.xai_model is not None
        and payload.xai_model.strip()
        != ((existing.xai_model or "") if existing else "")
        and bool(payload.xai_model.strip())
    )
    has_active_xai_key = bool(
        (payload.xai_api_key and payload.xai_api_key.strip())
        or (existing and existing.xai_api_key_encrypted and payload.xai_api_key != "")
    )
    if (payload.xai_api_key and payload.xai_api_key.strip()) or (
        xai_model_changed and has_active_xai_key
    ):
        checks.append(
            OrgAIConfigTestRequest(
                provider="xai",
                api_key=(
                    payload.xai_api_key.strip()
                    if payload.xai_api_key and payload.xai_api_key.strip()
                    else None
                ),
                model=_next_plain(
                    payload.xai_model,
                    existing.xai_model if existing else None,
                ),
            )
        )

    if payload.custom_endpoints is not None:
        existing_endpoints = {
            ep["id"]: ep for ep in _read_stored_custom_endpoints(existing)
        }
        for ep in payload.custom_endpoints:
            prev = existing_endpoints.get(ep.id)
            ep_changed = (
                prev is None
                or bool(ep.api_key and ep.api_key.strip())
                or ep.base_url.rstrip("/") != prev["base_url"].rstrip("/")
                or ep.models != prev["models"]
            )
            if ep_changed:
                checks.append(
                    OrgAIConfigTestRequest(
                        provider="private",
                        endpoint_id=ep.id,
                        api_key=(
                            ep.api_key.strip()
                            if ep.api_key and ep.api_key.strip()
                            else None
                        ),
                        base_url=ep.base_url,
                        model=ep.models[0],
                    )
                )
    else:
        private_changed = bool(
            next_private_url
            and next_private_model
            and (
                (payload.private_llm_api_key and payload.private_llm_api_key.strip())
                or (
                    payload.private_llm_base_url is not None
                    and payload.private_llm_base_url.strip()
                    != ((existing.private_llm_base_url or "") if existing else "")
                )
                or (
                    payload.private_llm_model is not None
                    and payload.private_llm_model.strip()
                    != ((existing.private_llm_model or "") if existing else "")
                )
            )
        )
        if private_changed:
            checks.append(
                OrgAIConfigTestRequest(
                    provider="private",
                    api_key=(
                        payload.private_llm_api_key.strip()
                        if payload.private_llm_api_key and payload.private_llm_api_key.strip()
                        else None
                    ),
                    base_url=next_private_url,
                    model=next_private_model,
                )
            )

    next_emb_provider = (
        payload.embedding_provider
        if payload.embedding_provider is not None
        else (existing.embedding_provider if existing else None)
    )
    next_emb_url = _next_plain(
        payload.private_embedding_base_url,
        existing.private_embedding_base_url if existing else None,
    )
    next_emb_model = _next_plain(
        payload.private_embedding_model,
        existing.private_embedding_model if existing else None,
    )
    emb_changed = bool(
        next_emb_provider == "private"
        and (
            (payload.embedding_provider == "private"
             and ((existing.embedding_provider if existing else None) != "private"))
            or (
                payload.private_embedding_base_url is not None
                and payload.private_embedding_base_url.strip()
                != ((existing.private_embedding_base_url or "") if existing else "")
            )
            or (
                payload.private_embedding_model is not None
                and payload.private_embedding_model.strip()
                != ((existing.private_embedding_model or "") if existing else "")
            )
        )
    )
    if emb_changed:
        target_emb_url = next_emb_url or next_private_url
        if not target_emb_url:
            raise InvalidInputError(
                "Private Embedding Base URL is required when Private Embeddings are enabled."
            )
        first_ep_key = (
            payload.custom_endpoints[0].api_key.strip()
            if payload.custom_endpoints
            and payload.custom_endpoints[0].api_key
            and payload.custom_endpoints[0].api_key.strip()
            else None
        )
        emb_api_key = (
            payload.private_llm_api_key.strip()
            if payload.private_llm_api_key and payload.private_llm_api_key.strip()
            else first_ep_key
        )
        checks.append(
            OrgAIConfigTestRequest(
                provider="private_embedding",
                api_key=emb_api_key,
                base_url=target_emb_url,
                model=next_emb_model,
            )
        )

    for test_req in checks:
        result = await test_org_ai_connection(db, org_id, test_req)
        if not result.ok:
            raise InvalidInputError(
                f"{test_req.provider} connection verification failed: {result.message}"
            )


async def _validate_and_resolve_ssrf_url(base_url: str) -> str:
    """Validate URL syntax/scheme and ensure resolved DNS IPs pass SSRF checks."""
    validated_url = validate_endpoint_url(base_url)
    if not validated_url:
        raise ValueError("A valid endpoint URL is required.")
    parsed = urlparse(validated_url)
    hostname = (parsed.hostname or "").strip()
    port = parsed.port or (443 if parsed.scheme.lower() == "https" else 80)
    addr_info = await asyncio.to_thread(
        socket.getaddrinfo,
        hostname,
        port,
        type=socket.SOCK_STREAM,
    )
    for _family, _socktype, _proto, _canonname, sockaddr in addr_info:
        ip_str = str(sockaddr[0]).split("%", 1)[0]
        validate_ip_address(ipaddress.ip_address(ip_str))
    return validated_url


def _same_origin(url_a: str, url_b: str) -> bool:
    """Return True when two URLs share scheme and host:port."""
    pa = urlparse(url_a.strip())
    pb = urlparse(url_b.strip())
    return pa.scheme.lower() == pb.scheme.lower() and pa.netloc.lower() == pb.netloc.lower()


def _extract_model_ids_from_payload(payload: object) -> list[str]:
    """Extract deduplicated model IDs from OpenAI /models or Ollama /models payloads."""
    if not isinstance(payload, dict):
        return []
    raw_items = payload.get("data")
    if not isinstance(raw_items, list):
        raw_items = payload.get("models")
    if not isinstance(raw_items, list):
        return []

    found: list[str] = []
    for item in raw_items:
        if isinstance(item, str):
            found.append(item)
        elif isinstance(item, dict):
            candidate = item.get("id") or item.get("model") or item.get("name")
            if isinstance(candidate, str):
                found.append(candidate)
    return _dedupe_models(found)


async def discover_org_endpoint_models(
    db: Session,
    org_id: str,
    payload: OrgEndpointModelsRequest,
) -> OrgEndpointModelsResponse:
    """Query ``{base_url}/models`` on a custom/private endpoint with SSRF protection."""
    config = get_org_ai_config(db, org_id)
    override_url = payload.base_url.rstrip("/") if payload.base_url else None
    stored_endpoints = _read_stored_custom_endpoints(config)

    matched_ep = (
        next((ep for ep in stored_endpoints if ep["id"] == payload.endpoint_id), None)
        if payload.endpoint_id
        else None
    )
    saved_url = (
        matched_ep["base_url"].rstrip("/")
        if matched_ep and matched_ep.get("base_url")
        else None
    )
    target_url = override_url or saved_url
    if not target_url:
        return OrgEndpointModelsResponse(
            ok=False,
            models=[],
            latency_ms=0,
            message="Enter a valid endpoint Base URL to query available models.",
        )

    if payload.api_key is not None:
        api_key = payload.api_key.strip() or None
    elif matched_ep and saved_url and _same_origin(target_url, saved_url):
        api_key = _safe_decrypt(matched_ep.get("api_key_encrypted"))
    else:
        api_key = None

    try:
        validated_url = await _validate_and_resolve_ssrf_url(target_url)
    except socket.gaierror:
        return OrgEndpointModelsResponse(
            ok=False,
            models=[],
            latency_ms=0,
            message="Could not resolve endpoint hostname.",
        )
    except ValueError as exc:
        return OrgEndpointModelsResponse(
            ok=False,
            models=[],
            latency_ms=0,
            message=str(exc),
        )

    normalized_base = validated_url.rstrip("/")
    headers = {"Authorization": f"Bearer {api_key}"} if api_key else {}
    started = time.perf_counter()

    try:
        async with httpx.AsyncClient(timeout=8.0, follow_redirects=False) as client:
            resp = await client.get(f"{normalized_base}/models", headers=headers)

        latency_ms = int((time.perf_counter() - started) * 1000)
        if not (200 <= resp.status_code < 300):
            return OrgEndpointModelsResponse(
                ok=False,
                models=[],
                latency_ms=latency_ms,
                message=_redact_secret(
                    f"Endpoint returned HTTP {resp.status_code} for /models.",
                    api_key,
                ),
            )

        try:
            body = resp.json()
        except ValueError:
            return OrgEndpointModelsResponse(
                ok=False,
                models=[],
                latency_ms=latency_ms,
                message="Endpoint returned non-JSON response for /models.",
            )

        models = _extract_model_ids_from_payload(body)
        if not models:
            return OrgEndpointModelsResponse(
                ok=False,
                models=[],
                latency_ms=latency_ms,
                message="Connected, but endpoint returned no model entries.",
            )

        return OrgEndpointModelsResponse(
            ok=True,
            models=models,
            latency_ms=latency_ms,
            message=f"Found {len(models)} available model{'s' if len(models) != 1 else ''}.",
        )
    except httpx.TimeoutException:
        latency_ms = int((time.perf_counter() - started) * 1000)
        return OrgEndpointModelsResponse(
            ok=False,
            models=[],
            latency_ms=latency_ms,
            message="Model query timed out after 8 seconds.",
        )
    except httpx.HTTPError as exc:
        latency_ms = int((time.perf_counter() - started) * 1000)
        return OrgEndpointModelsResponse(
            ok=False,
            models=[],
            latency_ms=latency_ms,
            message=_redact_secret(
                f"Could not query endpoint: {type(exc).__name__}", api_key
            ),
        )


async def _probe_chat_completion(
    client: httpx.AsyncClient,
    normalized_base: str,
    headers: dict[str, str],
    model: str,
) -> httpx.Response:
    """Probe ``{normalized_base}/chat/completions`` with a minimal 1-token payload."""
    request_headers = {**headers, "content-type": "application/json"}
    messages = [{"role": "user", "content": "ping"}]
    resp = await client.post(
        f"{normalized_base}/chat/completions",
        headers=request_headers,
        json={"model": model, "max_tokens": 1, "messages": messages},
    )
    if resp.status_code in (400, 422):
        # Reasoning / newer OpenAI models require max_completion_tokens instead of max_tokens
        resp = await client.post(
            f"{normalized_base}/chat/completions",
            headers=request_headers,
            json={"model": model, "max_completion_tokens": 1, "messages": messages},
        )
    return resp


async def test_org_ai_connection(
    db: Session,
    org_id: str,
    payload: OrgAIConfigTestRequest,
) -> OrgAIConfigTestResponse:
    """Perform a live connectivity check (8s timeout) for an org's configured provider."""
    config = get_org_ai_config(db, org_id)
    api_key, base_url, model = _resolve_test_inputs(config, payload)

    if payload.provider in ("openai", "anthropic", "xai") and not api_key:
        return OrgAIConfigTestResponse(
            ok=False,
            provider=payload.provider,
            latency_ms=0,
            message=f"No {payload.provider} API key configured to test.",
        )

    if payload.provider in ("private", "private_embedding") and not base_url:
        return OrgAIConfigTestResponse(
            ok=False,
            provider=payload.provider,
            latency_ms=0,
            message="A base URL is required for private endpoint testing.",
        )

    assert base_url is not None

    try:
        validated_url = await _validate_and_resolve_ssrf_url(base_url)
    except socket.gaierror:
        return OrgAIConfigTestResponse(
            ok=False,
            provider=payload.provider,
            latency_ms=0,
            message="Could not resolve provider hostname.",
        )
    except ValueError as exc:
        return OrgAIConfigTestResponse(
            ok=False,
            provider=payload.provider,
            latency_ms=0,
            message=str(exc),
        )

    normalized_base = validated_url.rstrip("/")
    started = time.perf_counter()

    try:
        async with httpx.AsyncClient(timeout=12.0, follow_redirects=False) as client:
            if payload.provider == "anthropic":
                headers = {
                    "x-api-key": api_key or "",
                    "anthropic-version": "2023-06-01",
                }
                anthropic_root = normalized_base.removesuffix("/v1")
                resp = await client.get(f"{anthropic_root}/v1/models", headers=headers)
                if resp.status_code == 404:
                    resp = await client.post(
                        f"{anthropic_root}/v1/messages",
                        headers={**headers, "content-type": "application/json"},
                        json={
                            "model": model or "claude-3-5-haiku-latest",
                            "max_tokens": 1,
                            "messages": [{"role": "user", "content": "ping"}],
                        },
                    )
            else:
                headers = (
                    {"Authorization": f"Bearer {api_key}"} if api_key else {}
                )
                resp = await client.get(f"{normalized_base}/models", headers=headers)

                if payload.provider == "private_embedding" and resp.status_code == 404:
                    resp = await client.post(
                        f"{normalized_base}/embeddings",
                        headers={**headers, "content-type": "application/json"},
                        json={"model": model or "nomic-embed-text", "input": "ping"},
                    )
                elif payload.provider == "private":
                    probe_model = model or "default"
                    if resp.status_code == 404 or (200 <= resp.status_code < 300 and model):
                        chat_resp = await _probe_chat_completion(
                            client, normalized_base, headers, probe_model
                        )
                        latency_ms = int((time.perf_counter() - started) * 1000)
                        if chat_resp.status_code == 404:
                            return OrgAIConfigTestResponse(
                                ok=False,
                                provider=payload.provider,
                                latency_ms=latency_ms,
                                message=_redact_secret(
                                    f"Chat completions endpoint returned HTTP 404 for model '{probe_model}'. Verify Base URL ends with /v1 and the model supports chat completions.",
                                    api_key,
                                ),
                            )
                        resp = chat_resp
                elif payload.provider in ("openai", "xai") and model and 200 <= resp.status_code < 300:
                    try:
                        listed = _extract_model_ids_from_payload(resp.json())
                    except ValueError:
                        listed = []
                    if listed and model not in listed:
                        chat_resp = await _probe_chat_completion(
                            client, normalized_base, headers, model
                        )
                        latency_ms = int((time.perf_counter() - started) * 1000)
                        if chat_resp.status_code == 404:
                            return OrgAIConfigTestResponse(
                                ok=False,
                                provider=payload.provider,
                                latency_ms=latency_ms,
                                message=_redact_secret(
                                    f"Model '{model}' is not available on this API key (HTTP 404). Select or enter a supported Model ID.",
                                    api_key,
                                ),
                            )
                        resp = chat_resp

        latency_ms = int((time.perf_counter() - started) * 1000)
        if 200 <= resp.status_code < 300:
            return OrgAIConfigTestResponse(
                ok=True,
                provider=payload.provider,
                latency_ms=latency_ms,
                message=f"Connected successfully (HTTP {resp.status_code}).",
            )

        return OrgAIConfigTestResponse(
            ok=False,
            provider=payload.provider,
            latency_ms=latency_ms,
            message=_redact_secret(
                f"Provider returned HTTP {resp.status_code}.", api_key
            ),
        )
    except httpx.TimeoutException:
        latency_ms = int((time.perf_counter() - started) * 1000)
        return OrgAIConfigTestResponse(
            ok=False,
            provider=payload.provider,
            latency_ms=latency_ms,
            message="Connection timed out after 8 seconds.",
        )
    except httpx.HTTPError as exc:
        latency_ms = int((time.perf_counter() - started) * 1000)
        return OrgAIConfigTestResponse(
            ok=False,
            provider=payload.provider,
            latency_ms=latency_ms,
            message=_redact_secret(f"Connection failed: {type(exc).__name__}", api_key),
        )
