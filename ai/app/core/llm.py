from typing import TYPE_CHECKING, Any, AsyncIterator, Dict, List, Literal, Optional, Tuple, Type

from langchain_core.documents import Document
from langchain_core.messages import (
    AIMessage,
    AIMessageChunk,
    BaseMessage,
    HumanMessage,
    SystemMessage,
)
from langchain_openai import ChatOpenAI

from app.core.config import settings
from app.core.exceptions import InvalidInputError
from app.core.org_ai_config import parse_model_ids
from app.schemas.org_config import validate_endpoint_url

if TYPE_CHECKING:
    from app.core.org_ai_config import OrgResolvedCredentials, ResolvedCustomEndpoint

try:
    from langchain_anthropic import ChatAnthropic
except ImportError:  # optional dependency
    ChatAnthropic = None  # type: ignore[assignment]

try:
    from langchain_xai import ChatXAI
except ImportError:  # optional dependency
    ChatXAI = None  # type: ignore[assignment]


Provider = Literal["openai", "anthropic", "xai", "private"]


class LLMService:
    """Service for interacting with OpenAI, Anthropic, xAI, and private chat models."""

    _ROLE_MAP: Dict[str, Type[BaseMessage]] = {
        "system": SystemMessage,
        "user": HumanMessage,
        "assistant": AIMessage,
    }

    @staticmethod
    def _validate_base_url(base_url: Optional[str]) -> Optional[str]:
        """Validate a custom provider endpoint URL before constructing an LLM client."""
        if not base_url:
            return None
        try:
            validated = validate_endpoint_url(base_url)
        except ValueError as exc:
            raise InvalidInputError(str(exc)) from exc
        return validated or None

    @staticmethod
    def _find_custom_endpoint(
        model_name: str,
        creds: Optional["OrgResolvedCredentials"] = None,
    ) -> Optional["ResolvedCustomEndpoint"]:
        """Return the matching custom endpoint for ``model_name``, if configured."""
        if creds is None or not creds.custom_endpoints:
            return None

        normalized = model_name.strip().lower()
        candidate = (
            normalized.split(":", 1)[1].strip()
            if normalized.startswith("private:")
            else normalized
        )
        for endpoint in creds.custom_endpoints:
            if any(m.lower() in (normalized, candidate) for m in endpoint.models):
                return endpoint

        if normalized in ("private", "private:default"):
            return creds.custom_endpoints[0]
        return None

    @staticmethod
    def _detect_provider(
        model_name: str,
        creds: Optional["OrgResolvedCredentials"] = None,
    ) -> Provider:
        """Infer the provider from the model name and optional org private model config."""
        if LLMService._find_custom_endpoint(model_name, creds) is not None:
            return "private"

        normalized = model_name.strip().lower()

        if creds is not None:
            org_provider_models: tuple[tuple[Provider, Optional[str]], ...] = (
                ("private", creds.private_llm_model if creds.private_llm_base_url else None),
                ("openai", creds.openai_model if creds.openai_api_key else None),
                ("anthropic", creds.anthropic_model if creds.anthropic_api_key else None),
                ("xai", creds.xai_model if creds.xai_api_key else None),
            )
            for candidate_provider, raw_models in org_provider_models:
                if any(
                    normalized == m.lower() for m in parse_model_ids(raw_models)
                ):
                    return candidate_provider

        if (
            creds is None
            and settings.PRIVATE_LLM_BASE_URL
            and settings.PRIVATE_LLM_MODEL
            and normalized in {m.lower() for m in parse_model_ids(settings.PRIVATE_LLM_MODEL)}
        ):
            return "private"

        if normalized.startswith(("gpt-", "o1", "o3", "o4")):
            return "openai"
        if normalized.startswith("claude-"):
            return "anthropic"
        if normalized.startswith("grok-"):
            return "xai"
        if normalized == "private" or normalized.startswith(
            (
                "private:",
                "mlx-community/",
                "llama",
                "qwen",
                "deepseek",
                "mistral",
                "gemma",
                "phi",
            )
        ):
            return "private"

        raise InvalidInputError(f"Unable to detect provider from model name: {model_name}")

    @staticmethod
    def _has_sandbox_provider_key(provider: Provider) -> bool:
        """Return True if the platform Sandbox environment has credentials for ``provider``."""
        if provider == "openai":
            return bool(settings.OPENAI_API_KEY)
        if provider == "anthropic":
            return bool(settings.ANTHROPIC_API_KEY)
        if provider == "xai":
            return bool(settings.XAI_API_KEY)
        return bool(settings.PRIVATE_LLM_BASE_URL and settings.PRIVATE_LLM_MODEL)

    @staticmethod
    def resolve_routing(
        model_name: str,
        provider: Optional[Provider] = None,
        creds: Optional["OrgResolvedCredentials"] = None,
    ) -> Tuple[Provider, str]:
        """Resolve effective ``(provider, model_name)`` applying Sandbox demo routing."""
        requested_provider = provider or LLMService._detect_provider(
            model_name, creds=creds
        )

        if requested_provider == "private":
            if creds is not None and not creds.is_sandbox:
                matched_ep = LLMService._find_custom_endpoint(model_name, creds)
                if (
                    matched_ep is None
                    and not creds.custom_endpoints
                    and not (creds.private_llm_base_url and creds.private_llm_model)
                ):
                    raise InvalidInputError(
                        "Custom / Private Endpoint is not configured and verified for this organization. Configure it in Organization Settings."
                    )
                return "private", model_name

            if settings.PRIVATE_LLM_BASE_URL and settings.PRIVATE_LLM_MODEL:
                return "private", settings.PRIVATE_LLM_MODEL
            raise InvalidInputError(
                "Custom / Private Endpoint is not configured for this workspace. Configure and verify a Custom Endpoint in Organization Settings."
            )

        if creds is not None and creds.is_sandbox:
            if not LLMService._has_sandbox_provider_key(requested_provider):
                raise InvalidInputError(
                    f"Provider '{requested_provider}' is not enabled in Sandbox mode. Configure and verify your key in Organization Settings."
                )

            has_sandbox_private = bool(
                settings.PRIVATE_LLM_BASE_URL and settings.PRIVATE_LLM_MODEL
            )
            if settings.SANDBOX_DEFAULT_MODEL:
                sandbox_model = settings.SANDBOX_DEFAULT_MODEL
                sandbox_provider = LLMService._detect_provider(sandbox_model)
                if LLMService._has_sandbox_provider_key(sandbox_provider):
                    return sandbox_provider, sandbox_model

            if has_sandbox_private:
                assert settings.PRIVATE_LLM_MODEL is not None
                return "private", settings.PRIVATE_LLM_MODEL

        return requested_provider, model_name

    @staticmethod
    def _get_api_key(
        provider: Provider,
        creds: Optional["OrgResolvedCredentials"] = None,
    ) -> str:
        """Return the provider-specific API key from org credentials or settings."""
        if creds is not None:
            key_map: Dict[Provider, Optional[str]] = {
                "openai": creds.openai_api_key,
                "anthropic": creds.anthropic_api_key,
                "xai": creds.xai_api_key,
                "private": creds.private_llm_api_key
                or ("local" if creds.private_llm_base_url else None),
            }
        else:
            key_map = {
                "openai": settings.OPENAI_API_KEY,
                "anthropic": settings.ANTHROPIC_API_KEY,
                "xai": settings.XAI_API_KEY,
                "private": settings.PRIVATE_LLM_API_KEY or "local",
            }

        api_key = key_map.get(provider)
        if not api_key:
            raise InvalidInputError(
                f"Missing API key for provider '{provider}'. Configure it in Organization Settings."
            )
        return api_key

    @staticmethod
    def _build_rag_system_message(
        rag_context: List[Document],
        strict_grounding: bool = False,
    ) -> SystemMessage:
        """Build the numbered citation system message for retrieved RAG context."""
        formatted_chunks: List[str] = []
        for idx, doc in enumerate(rag_context, start=1):
            meta = doc.metadata or {}
            citation_num = meta.get("citation_index") or idx
            file_name = meta.get("file_name") or meta.get("source") or "Document"
            page_num = meta.get("page_number")
            section_heading = meta.get("section_heading")

            header = f"[{citation_num}] {file_name}"
            if page_num is not None:
                header += f" (p. {page_num})"
            if section_heading:
                header += f" — {section_heading}"

            formatted_chunks.append(f"{header}\n{doc.page_content}")

        context_str = "\n\n---\n\n".join(formatted_chunks)
        if strict_grounding:
            instruction = (
                "Use ONLY the numbered sources below to answer the user's question. "
                "Cite supporting statements inline using [1], [2], etc. "
                "If the sources do not contain the answer, clearly state what is missing."
            )
        else:
            instruction = (
                "Use the following numbered sources to answer the user's question and cite "
                "supporting facts inline with [1], [2], etc. "
                "If the context is not relevant, say so clearly."
            )

        return SystemMessage(content=f"{instruction}\n\nSources:\n{context_str}")

    @staticmethod
    def _build_llm(
        model_name: str,
        streaming: bool = False,
        provider: Optional[Provider] = None,
        creds: Optional["OrgResolvedCredentials"] = None,
        **kwargs: Any,
    ) -> Any:
        """Initialize the appropriate LangChain chat model for the resolved provider."""
        resolved_provider, effective_model = LLMService.resolve_routing(
            model_name=model_name,
            provider=provider,
            creds=creds,
        )

        if resolved_provider == "openai":
            return ChatOpenAI(
                model=effective_model,
                streaming=streaming,
                api_key=LLMService._get_api_key("openai", creds=creds),
                **kwargs,
            )

        if resolved_provider == "anthropic":
            if ChatAnthropic is None:
                raise ImportError(
                    "langchain-anthropic is not installed. "
                    "Install it with: pip install -U langchain-anthropic"
                )

            anthropic_base_url = LLMService._validate_base_url(
                creds.anthropic_base_url
                if creds is not None
                else settings.ANTHROPIC_BASE_URL
            )
            anthropic_kwargs: Dict[str, Any] = dict(kwargs)
            if anthropic_base_url:
                anthropic_kwargs["base_url"] = anthropic_base_url

            return ChatAnthropic(
                model=effective_model,
                streaming=streaming,
                api_key=LLMService._get_api_key("anthropic", creds=creds),
                **anthropic_kwargs,
            )

        if resolved_provider == "xai":
            if ChatXAI is None:
                raise ImportError(
                    "langchain-xai is not installed. "
                    "Install it with: pip install -U langchain-xai"
                )

            return ChatXAI(
                model=effective_model,
                streaming=streaming,
                api_key=LLMService._get_api_key("xai", creds=creds),
                **kwargs,
            )

        if resolved_provider == "private":
            if creds is not None and not creds.is_sandbox:
                matched_ep = LLMService._find_custom_endpoint(effective_model, creds)
                if matched_ep is None and creds.custom_endpoints:
                    normalized_eff = effective_model.strip().lower()
                    if normalized_eff in ("private", "private:default"):
                        matched_ep = creds.custom_endpoints[0]
                    else:
                        raise InvalidInputError(
                            f"Model '{effective_model}' is not configured on this organization's custom endpoints. Select an active model from the switcher or add it in Settings."
                        )

                if matched_ep is not None:
                    private_base_url = matched_ep.base_url
                    private_api_key = matched_ep.api_key or "local"
                    private_default_model = ", ".join(matched_ep.models)
                else:
                    private_base_url = creds.private_llm_base_url
                    private_api_key = LLMService._get_api_key("private", creds=creds)
                    private_default_model = creds.private_llm_model

                if not private_base_url:
                    raise InvalidInputError(
                        "Private LLM base URL is not configured for this organization."
                    )
            else:
                private_base_url = (
                    settings.PRIVATE_LLM_BASE_URL or "http://localhost:11434/v1"
                )
                private_api_key = LLMService._get_api_key("private", creds=creds)
                private_default_model = settings.PRIVATE_LLM_MODEL

            validated_private_url = LLMService._validate_base_url(private_base_url)
            if not validated_private_url:
                raise InvalidInputError("Private LLM base URL is invalid or missing.")

            resolved_model = (
                effective_model.split(":", 1)[1].strip()
                if effective_model.lower().startswith("private:")
                else effective_model.strip()
            )
            if resolved_model.lower() in ("private", "default", ""):
                fallback_models = parse_model_ids(private_default_model)
                resolved_model = fallback_models[0] if fallback_models else "llama3.2"

            return ChatOpenAI(
                model=resolved_model,
                streaming=streaming,
                api_key=private_api_key,
                base_url=validated_private_url,
                **kwargs,
            )

        raise InvalidInputError(f"Unsupported provider: {resolved_provider}")

    @staticmethod
    def _to_langchain_messages(
        messages: List[Dict[str, str]],
        rag_context: Optional[List[Document]] = None,
        strict_grounding: bool = False,
    ) -> List[BaseMessage]:
        """Convert message dicts and optional RAG context to LangChain message objects."""
        lc_messages: List[BaseMessage] = []

        if rag_context:
            lc_messages.append(
                LLMService._build_rag_system_message(
                    rag_context, strict_grounding=strict_grounding
                )
            )

        for msg in messages:
            role = msg.get("role")
            content = msg.get("content")

            if role is None:
                raise ValueError("Message is missing required key: 'role'")
            if content is None:
                raise ValueError("Message is missing required key: 'content'")

            cls = LLMService._ROLE_MAP.get(role)
            if cls is None:
                raise ValueError(f"Unknown message role: {role}")

            lc_messages.append(cls(content=content))

        return lc_messages

    @staticmethod
    def _extract_reasoning(message: AIMessage | AIMessageChunk) -> Optional[str]:
        """Extract reasoning content from an AI message across provider metadata shapes."""
        additional_kwargs = message.additional_kwargs or {}

        reasoning = additional_kwargs.get("reasoning_content")
        if isinstance(reasoning, str) and reasoning:
            return reasoning

        reasoning = additional_kwargs.get("reasoning", {})
        if isinstance(reasoning, dict):
            content = reasoning.get("content")
            if isinstance(content, str) and content:
                return content

        if isinstance(reasoning, str) and reasoning:
            return reasoning

        return None

    @staticmethod
    async def generate(
        messages: List[Dict[str, str]],
        model_name: str = "gpt-5-mini",
        rag_context: Optional[List[Document]] = None,
        provider: Optional[Provider] = None,
        creds: Optional["OrgResolvedCredentials"] = None,
        strict_grounding: bool = False,
        **kwargs: Any,
    ) -> AIMessage:
        """Generate a single response from the configured LLM."""
        llm = LLMService._build_llm(
            model_name=model_name,
            streaming=False,
            provider=provider,
            creds=creds,
            **kwargs,
        )
        lc_messages = LLMService._to_langchain_messages(
            messages, rag_context, strict_grounding=strict_grounding
        )
        return await llm.ainvoke(lc_messages)

    @staticmethod
    async def stream(
        messages: List[Dict[str, str]],
        model_name: str = "gpt-5-mini",
        rag_context: Optional[List[Document]] = None,
        provider: Optional[Provider] = None,
        creds: Optional["OrgResolvedCredentials"] = None,
        strict_grounding: bool = False,
        **kwargs: Any,
    ) -> AsyncIterator[AIMessageChunk]:
        """Stream a response from the configured LLM."""
        llm = LLMService._build_llm(
            model_name=model_name,
            streaming=True,
            provider=provider,
            creds=creds,
            **kwargs,
        )
        lc_messages = LLMService._to_langchain_messages(
            messages, rag_context, strict_grounding=strict_grounding
        )
        async for chunk in llm.astream(lc_messages):
            yield chunk


def _extract_reasoning(message: AIMessage | AIMessageChunk) -> Optional[str]:
    """Backward compatibility wrapper. Use LLMService._extract_reasoning() instead."""
    return LLMService._extract_reasoning(message)
