"""RAG and embedding model dependency resolution with per-organization credential support."""

from functools import lru_cache
from typing import TYPE_CHECKING, Literal, Optional

from langchain_openai import OpenAIEmbeddings

from app.core.config import settings
from app.core.exceptions import InvalidInputError
from app.core.rag import RAG
from app.schemas.org_config import validate_endpoint_url

if TYPE_CHECKING:
    from app.core.org_ai_config import OrgResolvedCredentials


@lru_cache(maxsize=64)
def _build_embedding_model(
    provider: Literal["openai", "private"],
    model: str,
    base_url: str,
    api_key: str,
) -> OpenAIEmbeddings:
    """Create and cache an OpenAIEmbeddings instance for a credential tuple."""
    if provider == "private":
        return OpenAIEmbeddings(
            model=model,
            api_key=api_key,
            base_url=base_url,
            check_embedding_ctx_length=False,
        )

    return OpenAIEmbeddings(
        model=model,
        api_key=api_key,
    )


def _validate_embedding_base_url(base_url: Optional[str]) -> str:
    """Validate an embedding endpoint URL and convert validation errors to 400 InvalidInputError."""
    if not base_url:
        raise InvalidInputError(
            "Private embedding base URL is not configured for this organization."
        )
    try:
        validated = validate_endpoint_url(base_url)
    except ValueError as exc:
        raise InvalidInputError(str(exc)) from exc
    if not validated:
        raise InvalidInputError(
            "Private embedding base URL is not configured for this organization."
        )
    return validated


def get_embedding_model(
    creds: Optional["OrgResolvedCredentials"] = None,
) -> OpenAIEmbeddings:
    """Resolve the embedding model for an organization (or platform defaults)."""
    if creds is None:
        if settings.EMBEDDING_PROVIDER == "private":
            base_url = _validate_embedding_base_url(
                settings.PRIVATE_EMBEDDING_BASE_URL
                or settings.PRIVATE_LLM_BASE_URL
                or "http://localhost:11434/v1"
            )
            return _build_embedding_model(
                provider="private",
                model=settings.PRIVATE_EMBEDDING_MODEL,
                base_url=base_url,
                api_key=settings.PRIVATE_LLM_API_KEY or "local",
            )

        if not settings.OPENAI_API_KEY:
            raise InvalidInputError(
                "OPENAI_API_KEY is required when EMBEDDING_PROVIDER='openai'"
            )
        return _build_embedding_model(
            provider="openai",
            model="text-embedding-3-small",
            base_url="",
            api_key=settings.OPENAI_API_KEY,
        )

    if creds.embedding_provider == "private":
        if creds.is_sandbox:
            raw_base_url = (
                creds.private_embedding_base_url
                or creds.private_llm_base_url
                or settings.PRIVATE_EMBEDDING_BASE_URL
                or settings.PRIVATE_LLM_BASE_URL
                or "http://localhost:11434/v1"
            )
        else:
            raw_base_url = (
                creds.private_embedding_base_url or creds.private_llm_base_url
            )

        base_url = _validate_embedding_base_url(raw_base_url)
        model = creds.private_embedding_model or settings.PRIVATE_EMBEDDING_MODEL
        api_key = creds.private_embedding_api_key or "local"
        return _build_embedding_model(
            provider="private",
            model=model,
            base_url=base_url,
            api_key=api_key,
        )

    if not creds.embedding_openai_api_key:
        raise InvalidInputError(
            "OpenAI API key is required for OpenAI embeddings. Configure an OpenAI key or switch to private embeddings."
        )

    return _build_embedding_model(
        provider="openai",
        model="text-embedding-3-small",
        base_url="",
        api_key=creds.embedding_openai_api_key,
    )


def get_rag(creds: Optional["OrgResolvedCredentials"] = None) -> RAG:
    """Construct a RAG service instance using the resolved organization embeddings."""
    return RAG(embedding=get_embedding_model(creds=creds))
