"""Pydantic schemas and URL validators for per-organization AI configuration."""

import ipaddress
from datetime import datetime
from typing import List, Literal, Optional
from urllib.parse import urlparse

from pydantic import BaseModel, Field, field_validator

from app.core.config import settings

_BLOCKED_METADATA_HOSTS = frozenset(
    {
        "169.254.169.254",
        "fd00:ec2::254",
        "100.100.100.200",
        "metadata.google.internal",
        "metadata.goog",
    }
)

_BLOCKED_LOCAL_HOSTNAMES = frozenset(
    {
        "localhost",
        "localhost.localdomain",
        "host.docker.internal",
    }
)


def _is_non_canonical_ip_hostname(hostname: str) -> bool:
    """Return True if ``hostname`` looks like an obfuscated decimal/hex/octal/shorthand IP."""
    if hostname.isdigit() or hostname.startswith("0x"):
        return True

    labels = hostname.split(".")
    if len(labels) <= 4 and all(labels):
        def _is_int_literal(part: str) -> bool:
            if part.startswith("0x"):
                return len(part) > 2 and all(
                    ch in "0123456789abcdef" for ch in part[2:]
                )
            return part.isdigit()

        if all(_is_int_literal(part) for part in labels):
            if any(
                part.startswith("0x") or (len(part) > 1 and part.startswith("0"))
                for part in labels
            ):
                return True
            if len(labels) < 4:
                return True

    return False


def validate_ip_address(
    ip: ipaddress.IPv4Address | ipaddress.IPv6Address,
) -> None:
    """Validate an IP address against SSRF metadata, link-local, and private network rules."""
    if isinstance(ip, ipaddress.IPv6Address) and ip.ipv4_mapped is not None:
        ip = ip.ipv4_mapped

    if str(ip) in _BLOCKED_METADATA_HOSTS:
        raise ValueError("Blocked cloud metadata IP address in URL")

    if ip.is_link_local or ip.is_unspecified or ip.is_multicast or ip.is_reserved:
        raise ValueError(
            "Blocked link-local, unspecified, multicast, or reserved IP address in URL"
        )

    if not settings.allow_private_network_endpoints and (
        ip.is_loopback or ip.is_private
    ):
        raise ValueError(
            "Private and loopback network endpoints are disabled in this environment"
        )


def validate_endpoint_url(value: Optional[str]) -> Optional[str]:
    """Validate an optional HTTP/HTTPS endpoint URL and reject unsafe SSRF targets.

    Preserves ``""`` (empty string) so tri-state updates can explicitly clear a URL field.
    """
    if value is None:
        return None
    if not isinstance(value, str):
        raise ValueError("URL must be a string")

    trimmed = value.strip()
    if trimmed == "":
        return ""

    parsed = urlparse(trimmed)
    if parsed.scheme.lower() not in {"http", "https"}:
        raise ValueError("URL scheme must be http or https")

    hostname = (parsed.hostname or "").strip().lower().rstrip(".")
    if not hostname:
        raise ValueError("URL must include a valid hostname")

    if hostname in _BLOCKED_METADATA_HOSTS:
        raise ValueError("Blocked cloud metadata host in URL")

    if _is_non_canonical_ip_hostname(hostname):
        raise ValueError("Non-canonical IP address hostnames are not permitted")

    try:
        ip = ipaddress.ip_address(hostname)
    except ValueError:
        ip = None

    if ip is not None:
        validate_ip_address(ip)
    elif not settings.allow_private_network_endpoints and (
        hostname in _BLOCKED_LOCAL_HOSTNAMES
        or hostname.endswith(".local")
        or hostname.endswith(".internal")
    ):
        raise ValueError(
            "Private and loopback network endpoints are disabled in this environment"
        )

    return trimmed


class OrgCustomEndpointInput(BaseModel):
    """Input configuration for a single custom/private OpenAI-compatible endpoint."""

    id: str = Field(..., min_length=1, max_length=64)
    name: Optional[str] = Field(default=None, max_length=80)
    base_url: str
    models: List[str]
    api_key: Optional[str] = None

    @field_validator("id", mode="before")
    @classmethod
    def _trim_id(cls, v: object) -> object:
        return v.strip() if isinstance(v, str) else v

    @field_validator("name", mode="before")
    @classmethod
    def _trim_name(cls, v: object) -> Optional[str]:
        if v is None:
            return None
        if not isinstance(v, str):
            raise ValueError("Endpoint name must be a string")
        trimmed = v.strip()
        return trimmed or None

    @field_validator("base_url", mode="before")
    @classmethod
    def _validate_base_url(cls, v: Optional[str]) -> str:
        validated = validate_endpoint_url(v)
        if not validated:
            raise ValueError("Custom endpoint base_url must be non-empty")
        return validated

    @field_validator("models", mode="before")
    @classmethod
    def _normalize_models(cls, v: object) -> List[str]:
        if not isinstance(v, list):
            raise ValueError("models must be a list of model IDs")
        seen: set[str] = set()
        normalized: List[str] = []
        for item in v:
            if not isinstance(item, str):
                raise ValueError("Each model ID must be a string")
            cleaned = item.strip()
            if cleaned and cleaned not in seen:
                seen.add(cleaned)
                normalized.append(cleaned)
        if not normalized:
            raise ValueError("At least one non-empty model ID is required")
        return normalized


class OrgCustomEndpointResponse(BaseModel):
    """Safe API representation of a custom/private OpenAI-compatible endpoint."""

    id: str
    name: Optional[str] = None
    base_url: str
    models: List[str]
    has_api_key: bool = False
    api_key_masked: Optional[str] = None


class OrgAIConfigUpdate(BaseModel):
    """Tri-state update payload for organization AI config.

    - ``None`` (or omitted): keep existing stored value.
    - ``""`` (empty/whitespace string): clear existing stored value.
    - non-empty string: update (and encrypt if secret).
    """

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
    custom_endpoints: Optional[List[OrgCustomEndpointInput]] = None

    embedding_provider: Optional[Literal["openai", "private", ""]] = None
    private_embedding_base_url: Optional[str] = None
    private_embedding_model: Optional[str] = None

    default_model: Optional[str] = None

    @field_validator(
        "anthropic_base_url",
        "private_llm_base_url",
        "private_embedding_base_url",
        mode="before",
    )
    @classmethod
    def _validate_urls(cls, v: Optional[str]) -> Optional[str]:
        return validate_endpoint_url(v)


class SandboxUsageSchema(BaseModel):
    """Current daily Sandbox usage and limits for the organization."""

    chat_used: int
    chat_limit: int
    pdf_used: int
    pdf_limit: int
    rpm_limit: int


class AvailableProvidersSchema(BaseModel):
    """Providers that are actively configured and usable for this organization."""

    openai: bool = False
    anthropic: bool = False
    xai: bool = False
    private: bool = False
    private_embedding: bool = False


class OrgAIConfigResponse(BaseModel):
    """Safe API representation of an organization's AI config (never exposes raw secrets)."""

    org_id: str
    is_admin: bool = False
    is_sandbox: bool
    available_providers: AvailableProvidersSchema = Field(
        default_factory=AvailableProvidersSchema
    )

    has_openai_key: bool = False
    openai_api_key_masked: Optional[str] = None
    openai_model: Optional[str] = None

    has_anthropic_key: bool = False
    anthropic_api_key_masked: Optional[str] = None
    anthropic_base_url: Optional[str] = None
    anthropic_model: Optional[str] = None

    has_xai_key: bool = False
    xai_api_key_masked: Optional[str] = None
    xai_model: Optional[str] = None

    has_private_llm_key: bool = False
    private_llm_api_key_masked: Optional[str] = None
    private_llm_base_url: Optional[str] = None
    private_llm_model: Optional[str] = None
    custom_endpoints: List[OrgCustomEndpointResponse] = Field(default_factory=list)

    embedding_provider: Optional[Literal["openai", "private"]] = None
    private_embedding_base_url: Optional[str] = None
    private_embedding_model: Optional[str] = None

    default_model: Optional[str] = None
    updated_by: Optional[str] = None
    updated_at: Optional[datetime] = None
    sandbox_usage: Optional[SandboxUsageSchema] = None


class OrgAIConfigTestRequest(BaseModel):
    """Request body for live connectivity verification of an org AI provider."""

    provider: Literal["openai", "anthropic", "xai", "private", "private_embedding"]
    endpoint_id: Optional[str] = Field(
        default=None,
        description="Optional custom endpoint ID to resolve saved credentials for when testing 'private'.",
    )
    api_key: Optional[str] = Field(
        default=None,
        description="Optional unsaved API key to test; falls back to saved org key when omitted.",
    )
    base_url: Optional[str] = Field(
        default=None,
        description="Optional unsaved base URL to test; falls back to saved org URL when omitted.",
    )
    model: Optional[str] = None

    @field_validator("base_url", mode="before")
    @classmethod
    def _validate_test_url(cls, v: Optional[str]) -> Optional[str]:
        validated = validate_endpoint_url(v)
        return None if validated == "" else validated


class OrgAIConfigTestResponse(BaseModel):
    """Sanitized result of a live provider connectivity test."""

    ok: bool
    provider: str
    latency_ms: int
    message: str


class OrgEndpointModelsRequest(BaseModel):
    """Request body for querying available models from a custom/private endpoint."""

    endpoint_id: Optional[str] = None
    api_key: Optional[str] = Field(
        default=None,
        description="Optional token override; '' ignores saved key, None reuses saved endpoint key if same origin.",
    )
    base_url: Optional[str] = None

    @field_validator("base_url", mode="before")
    @classmethod
    def _validate_models_url(cls, v: Optional[str]) -> Optional[str]:
        validated = validate_endpoint_url(v)
        return None if validated == "" else validated


class OrgEndpointModelsResponse(BaseModel):
    """Discovered model IDs returned by a custom/private OpenAI-compatible endpoint."""

    ok: bool
    models: List[str] = Field(default_factory=list)
    latency_ms: int
    message: str
