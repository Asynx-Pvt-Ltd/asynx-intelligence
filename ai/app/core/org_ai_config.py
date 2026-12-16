"""Service layer for per-organization AI credentials, resolution, and live testing."""

import asyncio
import ipaddress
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
    SandboxUsageSchema,
    validate_endpoint_url,
    validate_ip_address,
)

logger = logging.getLogger(__name__)

_SECRET_FIELD_MAP: Tuple[Tuple[str, str], ...] = (
    ("openai_api_key", "openai_api_key_encrypted"),
    ("anthropic_api_key", "anthropic_api_key_encrypted"),
    ("xai_api_key", "xai_api_key_encrypted"),
    ("private_llm_api_key", "private_llm_api_key_encrypted"),
)

_PLAIN_FIELD_NAMES: Tuple[str, ...] = (
    "anthropic_base_url",
    "private_llm_base_url",
    "private_llm_model",
    "embedding_provider",
    "private_embedding_base_url",
    "private_embedding_model",
    "default_model",
)


@dataclass(frozen=True)
class OrgResolvedCredentials:
    """Resolved runtime AI credentials and mode for a specific organization."""

    org_id: str
    is_sandbox: bool

    openai_api_key: Optional[str] = None
    anthropic_api_key: Optional[str] = None
    anthropic_base_url: Optional[str] = None
    xai_api_key: Optional[str] = None

    private_llm_base_url: Optional[str] = None
    private_llm_api_key: Optional[str] = None
    private_llm_model: Optional[str] = None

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

    use_private_embed = config.embedding_provider == "private" or (
        bool(config.private_embedding_base_url)
        and config.embedding_provider != "openai"
    )

    if use_private_embed:
        emb_provider: Literal["openai", "private"] = "private"
        emb_openai_key: Optional[str] = None
        emb_private_url = (
            config.private_embedding_base_url or config.private_llm_base_url
        )
        emb_private_key = (
            private_llm_key or ("local" if emb_private_url else None)
        )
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
        anthropic_api_key=anthropic_key,
        anthropic_base_url=config.anthropic_base_url,
        xai_api_key=xai_key,
        private_llm_base_url=config.private_llm_base_url,
        private_llm_api_key=(
            private_llm_key or ("local" if config.private_llm_base_url else None)
        ),
        private_llm_model=config.private_llm_model,
        embedding_provider=emb_provider,
        embedding_openai_api_key=emb_openai_key,
        private_embedding_base_url=emb_private_url,
        private_embedding_api_key=emb_private_key,
        private_embedding_model=emb_private_model,
        default_model=config.default_model,
    )


def _apply_tri_state_secret(
    record: OrganizationAIConfig,
    column_name: str,
    value: Optional[str],
) -> None:
    """Apply tri-state secret update: None=keep, ''=clear, non-empty=encrypt."""
    if value is None:
        return
    trimmed = value.strip()
    setattr(record, column_name, encrypt_secret(trimmed) if trimmed else None)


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
    if record is None:
        record = OrganizationAIConfig(org_id=org_id)
        db.add(record)

    for input_field, column_name in _SECRET_FIELD_MAP:
        _apply_tri_state_secret(record, column_name, getattr(payload, input_field))

    for field_name in _PLAIN_FIELD_NAMES:
        _apply_tri_state_string(record, field_name, getattr(payload, field_name))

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

    openai_plain = _safe_decrypt(config.openai_api_key_encrypted)
    anthropic_plain = _safe_decrypt(config.anthropic_api_key_encrypted)
    xai_plain = _safe_decrypt(config.xai_api_key_encrypted)
    private_plain = _safe_decrypt(config.private_llm_api_key_encrypted)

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
            openai=bool(openai_plain),
            anthropic=bool(anthropic_plain),
            xai=bool(xai_plain),
            private=bool(config.private_llm_base_url and config.private_llm_model),
            private_embedding=emb_provider == "private"
            and bool(config.private_embedding_base_url or config.private_llm_base_url),
        )

    return OrgAIConfigResponse(
        org_id=org_id,
        is_admin=resolved_is_admin,
        is_sandbox=is_sandbox,
        available_providers=available_providers,
        has_openai_key=bool(openai_plain),
        openai_api_key_masked=mask_secret(openai_plain) if include_masks else None,
        has_anthropic_key=bool(anthropic_plain),
        anthropic_api_key_masked=(
            mask_secret(anthropic_plain) if include_masks else None
        ),
        anthropic_base_url=config.anthropic_base_url,
        has_xai_key=bool(xai_plain),
        xai_api_key_masked=mask_secret(xai_plain) if include_masks else None,
        has_private_llm_key=bool(private_plain),
        private_llm_api_key_masked=(
            mask_secret(private_plain) if include_masks else None
        ),
        private_llm_base_url=config.private_llm_base_url,
        private_llm_model=config.private_llm_model,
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
    override_model = payload.model.strip() if payload.model and payload.model.strip() else None

    if payload.provider == "openai":
        saved_key = _safe_decrypt(config.openai_api_key_encrypted) if config else None
        return override_key or saved_key, override_url or "https://api.openai.com/v1", override_model

    if payload.provider == "anthropic":
        saved_key = _safe_decrypt(config.anthropic_api_key_encrypted) if config else None
        saved_url = config.anthropic_base_url.rstrip("/") if config and config.anthropic_base_url else None
        return override_key or saved_key, override_url or saved_url or "https://api.anthropic.com", override_model

    if payload.provider == "xai":
        saved_key = _safe_decrypt(config.xai_api_key_encrypted) if config else None
        return override_key or saved_key, override_url or "https://api.x.ai/v1", override_model

    if payload.provider == "private":
        saved_key = _safe_decrypt(config.private_llm_api_key_encrypted) if config else None
        saved_url = config.private_llm_base_url.rstrip("/") if config and config.private_llm_base_url else None
        saved_model = config.private_llm_model if config else None
        return override_key or saved_key, override_url or saved_url, override_model or saved_model

    # private_embedding
    saved_key = _safe_decrypt(config.private_llm_api_key_encrypted) if config else None
    saved_url = (
        (config.private_embedding_base_url or config.private_llm_base_url).rstrip("/")
        if config and (config.private_embedding_base_url or config.private_llm_base_url)
        else None
    )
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
            "Private LLM Model ID is required whenever a Private Base URL is set."
        )
    if next_private_model and not next_private_url:
        raise InvalidInputError(
            "Private LLM Base URL is required whenever a Private Model ID is set."
        )

    checks: list[OrgAIConfigTestRequest] = []

    if payload.openai_api_key and payload.openai_api_key.strip():
        checks.append(
            OrgAIConfigTestRequest(
                provider="openai",
                api_key=payload.openai_api_key.strip(),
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
            )
        )

    if payload.xai_api_key and payload.xai_api_key.strip():
        checks.append(
            OrgAIConfigTestRequest(
                provider="xai",
                api_key=payload.xai_api_key.strip(),
            )
        )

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
        checks.append(
            OrgAIConfigTestRequest(
                provider="private_embedding",
                api_key=(
                    payload.private_llm_api_key.strip()
                    if payload.private_llm_api_key and payload.private_llm_api_key.strip()
                    else None
                ),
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
        async with httpx.AsyncClient(timeout=8.0, follow_redirects=False) as client:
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
                if resp.status_code == 404:
                    if payload.provider == "private_embedding":
                        resp = await client.post(
                            f"{normalized_base}/embeddings",
                            headers={**headers, "content-type": "application/json"},
                            json={"model": model or "nomic-embed-text", "input": "ping"},
                        )
                    elif payload.provider == "private":
                        resp = await client.post(
                            f"{normalized_base}/chat/completions",
                            headers={**headers, "content-type": "application/json"},
                            json={
                                "model": model or "default",
                                "max_tokens": 1,
                                "messages": [{"role": "user", "content": "ping"}],
                            },
                        )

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
