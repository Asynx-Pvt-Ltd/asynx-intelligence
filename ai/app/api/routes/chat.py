import asyncio
import json
import logging
from typing import Any, Dict, List, Optional, Tuple

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from langchain_core.documents import Document

from app.api.deps import TenantContext, get_tenant_context
from app.api.routes import chat_history
from app.core.chat_history import ChatHistoryService
from app.core.db import SessionLocal
from app.core.exceptions import (
    ERROR_MESSAGES,
    AIBackendException,
    ConversationNotFoundError,
    InvalidInputError,
    UnauthorizedAccessError,
)
from app.core.llm import LLMService
from app.core.message_utils import (
    extract_last_user_message,
    prepare_messages_for_llm,
)
from app.core.org_ai_config import (
    OrgResolvedCredentials,
    redact_credentials,
    resolve_org_credentials,
)
from app.core.rag.dependencies import get_rag
from app.core.rate_limit import consume_sandbox_quota, sanitize_k, sanitize_llm_options
from app.schemas.chat import ChatRequest, ChatResponse, ConversationUpdate

router = APIRouter(prefix="/chat", tags=["Chat Bot"])
logger = logging.getLogger("app.chat")


def _extract_text_content(content: Any) -> str:
    """Normalize LangChain message/chunk content (str or block list) to plain text."""
    if content is None:
        return ""
    if isinstance(content, str):
        return content
    if isinstance(content, list):
        parts: List[str] = []
        for block in content:
            if isinstance(block, str):
                parts.append(block)
            elif isinstance(block, dict):
                block_type = block.get("type")
                if block_type in (None, "text", "output_text") and isinstance(
                    block.get("text"), str
                ):
                    parts.append(block["text"])
        return "".join(parts)
    return str(content)


def _retrieve_context(
    vector_index: Optional[str],
    query: str,
    k: int,
    creds: OrgResolvedCredentials,
) -> Optional[List[Document]]:
    """Retrieve RAG context documents for a verified org-scoped vector index."""
    if not vector_index or k <= 0 or not query.strip():
        return None
    if not vector_index.startswith(f"org_{creds.org_id}_"):
        raise UnauthorizedAccessError("Vector index")

    rag = get_rag(creds)
    rag.init_db(collection_name=vector_index)
    return rag.similarity_search(query, k=k)


async def _prepare_chat_execution(
    request: ChatRequest,
    tenant: TenantContext,
    streaming: bool,
) -> Tuple[
    OrgResolvedCredentials,
    Optional[List[Document]],
    List[Dict[str, Any]],
    Dict[str, Any],
]:
    """Validate chat input, retrieve RAG context, validate LLM config, and consume quota."""
    if not request.messages:
        raise HTTPException(
            status_code=400,
            detail=ERROR_MESSAGES["EMPTY_MESSAGES"],
        )

    vector_index: Optional[str] = None
    db = SessionLocal()
    try:
        if request.conversation_id:
            conversation = ChatHistoryService.get_conversation(
                db, request.conversation_id, org_id=tenant.org_id
            )
            if not conversation:
                raise ConversationNotFoundError(
                    str(request.conversation_id)
                ).to_http_exception()
            vector_index = conversation.vector_index

        creds = resolve_org_credentials(db, tenant.org_id)
    finally:
        db.close()

    if vector_index and not vector_index.startswith(f"org_{tenant.org_id}_"):
        raise UnauthorizedAccessError("Vector index").to_http_exception()

    effective_k = sanitize_k(request.k, is_sandbox=creds.is_sandbox)
    llm_options = sanitize_llm_options(request.kwargs, is_sandbox=creds.is_sandbox)
    last_user_msg = extract_last_user_message(request.messages)

    try:
        rag_context = await asyncio.to_thread(
            _retrieve_context,
            vector_index=vector_index,
            query=last_user_msg,
            k=effective_k,
            creds=creds,
        )
    except HTTPException:
        raise
    except AIBackendException as e:
        raise e.to_http_exception()
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"RAG retrieval failed: {e}")

    try:
        LLMService._build_llm(
            model_name=request.model_name,
            streaming=streaming,
            creds=creds,
            **llm_options,
        )
    except HTTPException:
        raise
    except AIBackendException as e:
        raise e.to_http_exception()
    except ValueError as e:
        raise InvalidInputError(str(e)).to_http_exception()
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"LLM initialization failed: {e}")

    db = SessionLocal()
    try:
        if creds.is_sandbox:
            consume_sandbox_quota(db, tenant.org_id, "chat")

        if request.conversation_id:
            ChatHistoryService.update_conversation(
                db=db,
                conversation_id=request.conversation_id,
                conversation_in=ConversationUpdate(model_name=request.model_name),
                org_id=tenant.org_id,
            )
    finally:
        db.close()

    messages_for_llm = prepare_messages_for_llm(
        messages=request.messages,
        include_structured_output=True,
        include_rag_context=bool(rag_context),
    )

    return creds, rag_context, messages_for_llm, llm_options


@router.post("/stream")
async def stream_chat_response(
    request: ChatRequest,
    tenant: TenantContext = Depends(get_tenant_context),
):
    """Stream a chat response from the LLM as Server-Sent Events (SSE)."""
    creds, rag_context, messages_for_llm, llm_options = await _prepare_chat_execution(
        request=request,
        tenant=tenant,
        streaming=True,
    )

    async def event_generator():
        try:
            async for chunk in LLMService.stream(
                messages=messages_for_llm,
                model_name=request.model_name,
                rag_context=rag_context,
                creds=creds,
                **llm_options,
            ):
                token_text = _extract_text_content(chunk.content)
                if token_text:
                    yield f"data: {json.dumps({'token': token_text})}\n\n"

                reasoning = LLMService._extract_reasoning(chunk)
                if reasoning:
                    yield f"data: {json.dumps({'reasoning': reasoning})}\n\n"

            yield "data: [DONE]\n\n"
        except Exception as e:
            logger.exception("Chat stream error for model=%s", request.model_name)
            yield f"data: {json.dumps({'error': redact_credentials(str(e), creds)})}\n\n"

    return StreamingResponse(event_generator(), media_type="text/event-stream")


@router.post("/response", response_model=ChatResponse)
async def get_chat_response(
    request: ChatRequest,
    tenant: TenantContext = Depends(get_tenant_context),
):
    """Get a non-streaming chat response from the LLM."""
    creds, rag_context, messages_for_llm, llm_options = await _prepare_chat_execution(
        request=request,
        tenant=tenant,
        streaming=False,
    )

    try:
        ai_message = await LLMService.generate(
            messages=messages_for_llm,
            model_name=request.model_name,
            rag_context=rag_context,
            creds=creds,
            **llm_options,
        )
    except AIBackendException as e:
        raise e.to_http_exception()
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=redact_credentials(f"LLM generation failed: {e}", creds),
        )

    usage = None
    if ai_message.usage_metadata:
        usage = {
            "input_tokens": ai_message.usage_metadata.get("input_tokens"),
            "output_tokens": ai_message.usage_metadata.get("output_tokens"),
            "total_tokens": ai_message.usage_metadata.get("total_tokens"),
        }

    return ChatResponse(
        content=_extract_text_content(ai_message.content),
        model_name=request.model_name,
        usage=usage,
        reasoning_content=LLMService._extract_reasoning(ai_message),
    )


router.include_router(chat_history.router)
