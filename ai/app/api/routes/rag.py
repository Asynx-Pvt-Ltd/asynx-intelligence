import asyncio
import logging
import os
import tempfile
from typing import List, Literal, Optional
from uuid import UUID, uuid4

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from sqlalchemy.orm import Session

from app.api.deps import TenantContext, get_tenant_context
from app.core.chat_history import ChatHistoryService
from app.core.db import get_db
from app.core.exceptions import (
    ERROR_MESSAGES,
    AIBackendException,
    ConversationNotFoundError,
    DocumentParsingError,
    DocumentUploadError,
    InvalidInputError,
    UnauthorizedAccessError,
)
from app.core.org_ai_config import redact_credentials, resolve_org_credentials
from app.core.rag.chunker import chunk_document
from app.core.rag.dependencies import get_rag
from app.core.rag.parsers import (
    SUPPORTED_DOCUMENT_EXTENSIONS,
    parse_document_file,
)
from app.core.rag.parsers.base import DocumentParserError
from app.core.rag.vector_index_utils import (
    build_vector_index_name,
    parse_conversation_id_from_vector_index,
)
from app.core.rate_limit import consume_sandbox_quota
from app.models.chat import ConversationMessage
from app.schemas.rag import RAGDeleteRequest, RAGDeleteResponse, RAGUploadResponse

router = APIRouter(prefix="/rag", tags=["RAG"])
logger = logging.getLogger("app.rag")


@router.post("/upload", response_model=RAGUploadResponse)
async def upload_document(
    file: UploadFile = File(..., description="Document file to upload."),
    conversation_id: str = Form(
        ..., description="Conversation ID to associate with this upload."
    ),
    user_id: Optional[str] = Form(default=None),
    org_id: Optional[str] = Form(default=None),
    chunk_size: int = Form(
        default=500, ge=100, description="Chunk size in characters."
    ),
    chunk_overlap: int = Form(default=50, ge=0, description="Overlap between chunks."),
    parser_strategy: Literal["quality", "speed"] = Form(
        default="speed",
        description="Parser strategy: 'quality' (marker-pdf) or 'speed' (pypdf).",
    ),
    tenant: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    """Upload a document and add it to an org-scoped conversation's RAG vector store."""
    del user_id, org_id  # Authoritative identity comes strictly from TenantContext

    if chunk_overlap >= chunk_size:
        raise InvalidInputError(
            "chunk_overlap must be smaller than chunk_size."
        ).to_http_exception()

    if not file.filename:
        raise InvalidInputError(ERROR_MESSAGES["INVALID_FILE_TYPE"]).to_http_exception()

    ext = os.path.splitext(file.filename)[1].lower()
    if ext == ".doc":
        raise InvalidInputError(
            "Legacy .doc files are not supported. Please convert to .docx or .pdf."
        ).to_http_exception()
    if ext not in SUPPORTED_DOCUMENT_EXTENSIONS:
        raise InvalidInputError(ERROR_MESSAGES["INVALID_FILE_TYPE"]).to_http_exception()

    if not conversation_id or not conversation_id.strip():
        raise InvalidInputError(
            ERROR_MESSAGES["INVALID_CONVERSATION_ID"]
        ).to_http_exception()

    try:
        conv_uuid = UUID(conversation_id)
    except ValueError:
        raise InvalidInputError(
            ERROR_MESSAGES["INVALID_CONVERSATION_ID"]
        ).to_http_exception()

    conversation = ChatHistoryService.get_conversation(
        db, conv_uuid, org_id=tenant.org_id
    )
    if not conversation:
        raise ConversationNotFoundError(conversation_id).to_http_exception()
    if conversation.user_id != tenant.user_id:
        raise UnauthorizedAccessError("Conversation").to_http_exception()

    creds = resolve_org_credentials(db, tenant.org_id)
    new_vector_index = build_vector_index_name(tenant.org_id, conversation.id)

    tmp_path: Optional[str] = None
    try:
        with tempfile.NamedTemporaryFile(delete=False, suffix=ext) as tmp:
            content = await file.read()
            tmp.write(content)
            tmp_path = tmp.name

        raw_corpus, _fmt, _images = await asyncio.to_thread(
            parse_document_file,
            tmp_path,
            parser_strategy,
        )

        chunks = chunk_document(
            text=raw_corpus,
            metadata={"source": file.filename, "vector_index": new_vector_index},
            chunk_size=chunk_size,
            chunk_overlap=chunk_overlap,
        )

        if not chunks:
            raise InvalidInputError(
                ERROR_MESSAGES["EMPTY_DOCUMENT"]
            ).to_http_exception()

        rag = get_rag(creds)
        if creds.is_sandbox:
            consume_sandbox_quota(db, tenant.org_id, "pdf")

        def _index_chunks() -> List[str]:
            rag.init_db(collection_name=new_vector_index)
            return rag.add_documents(chunks)

        doc_ids = await asyncio.to_thread(_index_chunks)

        ChatHistoryService.update_conversation_rag(
            db,
            conversation.id,
            vector_index=new_vector_index,
            org_id=tenant.org_id,
        )

        return RAGUploadResponse(
            vector_index=new_vector_index,
            document_ids=doc_ids,
            num_chunks=len(chunks),
            conversation_id=str(conversation.id),
            file_id=uuid4(),
            file_name=file.filename,
        )

    except DocumentParserError as e:
        logger.exception("RAG document parsing failed for %s", file.filename)
        raise DocumentParsingError(str(e), original_error=e).to_http_exception()
    except HTTPException:
        raise
    except AIBackendException as e:
        raise e.to_http_exception()
    except Exception as e:
        logger.exception("RAG upload failed for %s", file.filename)
        raise DocumentUploadError(
            redact_credentials(str(e), creds), original_error=e
        ).to_http_exception()
    finally:
        if tmp_path and os.path.exists(tmp_path):
            os.unlink(tmp_path)


@router.delete("/delete", response_model=RAGDeleteResponse)
async def delete_documents(
    request: RAGDeleteRequest,
    tenant: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    """Delete documents from an org-owned RAG vector store."""
    if not request.document_ids:
        raise InvalidInputError(
            ERROR_MESSAGES["EMPTY_DOCUMENT_IDS"]
        ).to_http_exception()

    if not request.vector_index.startswith(f"org_{tenant.org_id}_"):
        raise UnauthorizedAccessError("Vector index").to_http_exception()

    conversation_id = parse_conversation_id_from_vector_index(request.vector_index)
    if conversation_id is None:
        raise UnauthorizedAccessError("Vector index").to_http_exception()

    conversation = ChatHistoryService.get_conversation(
        db, conversation_id, org_id=tenant.org_id
    )
    if not conversation:
        raise ConversationNotFoundError(str(conversation_id)).to_http_exception()

    creds = resolve_org_credentials(db, tenant.org_id)

    try:
        rag = get_rag(creds)

        def _delete_docs() -> None:
            rag.init_db(collection_name=request.vector_index)
            rag.delete(request.document_ids)

        await asyncio.to_thread(_delete_docs)

        message_count = (
            db.query(ConversationMessage)
            .filter(ConversationMessage.conversation_id == conversation_id)
            .count()
        )
        if (
            conversation.is_draft
            and message_count == 0
            and conversation.vector_index == request.vector_index
        ):
            ChatHistoryService.delete_conversation(
                db, conversation_id, org_id=tenant.org_id
            )

        return RAGDeleteResponse(
            vector_index=request.vector_index,
            deleted_ids=request.document_ids,
        )
    except HTTPException:
        raise
    except AIBackendException as e:
        raise e.to_http_exception()
    except Exception as e:
        raise DocumentUploadError(
            f"Delete failed: {str(e)}", original_error=e
        ).to_http_exception()
