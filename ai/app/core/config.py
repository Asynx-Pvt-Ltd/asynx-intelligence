import os
from typing import Literal, Annotated, Any, List, Optional
from pydantic_settings import BaseSettings, SettingsConfigDict
from pydantic import HttpUrl, AnyUrl, BeforeValidator, computed_field, field_validator


def _resolve_env_files() -> tuple[str, ...]:
    """Load base `.env` and layer development overrides when not running in production."""
    runtime_env = (os.getenv("ENVIRONMENT") or os.getenv("NODE_ENV") or "").strip().lower()
    if runtime_env == "production":
        return (".env", ".env.production")
    return (".env", ".env.development", ".env.development.local")


def parse_cors(v: Any) -> List[str] | str:
    if isinstance(v, str) and not v.startswith("["):
        return [i.strip() for i in v.split(",") if i.strip()]
    elif isinstance(v, List | str):
        return v
    raise ValueError(v)


class Settings(BaseSettings):
    PROJECT_NAME: str = "Asynx Intelligence API"
    model_config = SettingsConfigDict(
        env_file=_resolve_env_files(),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    API_V1_STR: str = "/api/v1"
    ENVIRONMENT: Literal["local", "development", "staging", "production"] = "local"
    SENTRY_DSN: HttpUrl | None = None
    POSTGRES_URI: str

    @field_validator(
        "SENTRY_DSN",
        "OPENAI_API_KEY",
        "ANTHROPIC_API_KEY",
        "ANTHROPIC_BASE_URL",
        "XAI_API_KEY",
        "INTERNAL_API_KEY",
        "PRIVATE_LLM_BASE_URL",
        "PRIVATE_LLM_MODEL",
        "PRIVATE_EMBEDDING_BASE_URL",
        "LLAMA_CLOUD_API_KEY",
        "CONFIG_ENCRYPTION_KEY",
        "SANDBOX_DEFAULT_MODEL",
        "ALLOW_PRIVATE_NETWORK_ENDPOINTS",
        "SMTP_USER",
        "SMTP_PASSWORD",
        "TWENTY_API_URL",
        "TWENTY_API_KEY",
        mode="before",
    )
    @classmethod
    def empty_str_to_none(cls, value: Any) -> Any:
        """Normalize empty or whitespace-only optional config strings to None."""
        if isinstance(value, str) and not value.strip():
            return None
        return value

    OPENAI_API_KEY: str | None = None
    ANTHROPIC_API_KEY: str | None = None
    ANTHROPIC_BASE_URL: str | None = None
    XAI_API_KEY: str | None = None
    INTERNAL_API_KEY: str | None = None
    REQUIRE_INTERNAL_AUTH: bool = False
    CONFIG_ENCRYPTION_KEY: str | None = None
    ALLOW_PRIVATE_NETWORK_ENDPOINTS: Optional[bool] = None

    DEMO_DAILY_CHAT_LIMIT: int = 25
    DEMO_DAILY_PDF_LIMIT: int = 3
    DEMO_RPM_LIMIT: int = 10
    DEMO_MAX_TOKENS: int = 2048
    DEMO_MAX_K: int = 10
    SANDBOX_DEFAULT_MODEL: Optional[str] = "gpt-5-mini"

    PRIVATE_LLM_BASE_URL: str | None = None
    PRIVATE_LLM_API_KEY: str = "local"
    PRIVATE_LLM_MODEL: str | None = None

    EMBEDDING_PROVIDER: Literal["openai", "private"] = "openai"
    PRIVATE_EMBEDDING_BASE_URL: str | None = None
    PRIVATE_EMBEDDING_MODEL: str = "nomic-embed-text"
    
    LLAMA_CLOUD_API_KEY: Optional[str] = None

    SMTP_HOST: str = "mx1.asynx.in"
    SMTP_PORT: int = 587
    SMTP_USE_TLS: bool = True
    SMTP_USE_SSL: bool = False
    SMTP_USER: str | None = None
    SMTP_PASSWORD: str | None = None
    SMTP_FROM_EMAIL: str = "noreply@asynx.in"
    SMTP_FROM_NAME: str = "Keystone by Asynx"
    CONTACT_RECIPIENT_EMAIL: str = "info@asynx.in"

    TWENTY_API_URL: str | None = None
    TWENTY_API_KEY: str | None = None

    FRONTEND_HOST: str = "http://localhost:3000"
    BACKEND_CORS_ORIGINS: Annotated[List[AnyUrl] | str, BeforeValidator(parse_cors)] = (
        []
    )

    @property
    def sqlalchemy_database_uri(self) -> str:
        """Return POSTGRES_URI normalized to the psycopg v3 SQLAlchemy dialect."""
        uri = self.POSTGRES_URI.strip()
        if uri.startswith("postgresql://"):
            return uri.replace("postgresql://", "postgresql+psycopg://", 1)
        if uri.startswith("postgres://"):
            return uri.replace("postgres://", "postgresql+psycopg://", 1)
        return uri

    @property
    def allow_private_network_endpoints(self) -> bool:
        """Whether private/loopback network endpoints are permitted for org AI configs."""
        if self.ALLOW_PRIVATE_NETWORK_ENDPOINTS is not None:
            return self.ALLOW_PRIVATE_NETWORK_ENDPOINTS
        return self.ENVIRONMENT != "production"

    @computed_field  # type: ignore[prop-decorator]
    @property
    def all_cors_origins(self) -> List[str]:
        origins = [str(origin).rstrip("/") for origin in self.BACKEND_CORS_ORIGINS]
        if self.FRONTEND_HOST:
            origins.append(self.FRONTEND_HOST.rstrip("/"))
        return origins


settings = Settings()
