"""Routes for document upload, Knowledge Vault departments, document management, and demo seeding."""

import asyncio
import hashlib
import logging
import os
import tempfile
import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List, Literal, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile
from sqlalchemy.orm import Session

from app.api.deps import TenantContext, get_tenant_context
from app.core.chat_history import ChatHistoryService
from app.core.config import settings
from app.core.db import SessionLocal, get_db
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
from app.core.rag.chunker import chunk_segments, sanitize_pg_text
from app.core.rag.dependencies import get_rag
from app.core.rag.parsers import (
    SUPPORTED_DOCUMENT_EXTENSIONS,
    has_quality_pdf_engines,
)
from app.core.rag.parsers.base import DocumentParserError
from app.core.rag.vault_service import (
    MAX_UPLOAD_BYTES,
    SANDBOX_MAX_PAGES,
    build_vault_vector_index,
    create_department,
    delete_document,
    find_duplicate_document,
    list_departments,
    list_documents,
    parse_uploaded_file_segments,
    resolve_embedding_profile,
    seed_demo_documents,
    update_document,
    validate_department_access,
    validate_upload_payload,
)
from app.core.rag.vector_index_utils import (
    build_vector_index_name,
    parse_conversation_id_from_vector_index,
)
from app.core.rate_limit import consume_sandbox_quota
from app.models.chat import ConversationMessage
from app.models.document import OrgDocument, OrgDocumentChunk
from app.schemas.rag import (
    DemoSeedResponse,
    DepartmentCreate,
    DepartmentResponse,
    RAGCapabilitiesResponse,
    RAGDeleteRequest,
    RAGDeleteResponse,
    RAGUploadResponse,
    VaultDocumentListResponse,
    VaultDocumentResponse,
    VaultDocumentUpdate,
)

router = APIRouter(prefix="/rag", tags=["RAG"])
logger = logging.getLogger("app.rag")


@router.get("/capabilities", response_model=RAGCapabilitiesResponse)
def get_rag_capabilities(
    tenant: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    """Report supported document formats, upload limits, parser engines, and embedding profile."""
    creds = resolve_org_credentials(db, tenant.org_id)
    try:
        embedding_profile, _dim = resolve_embedding_profile(creds)
    except Exception:
        embedding_profile = f"{creds.embedding_provider}:unconfigured"

    return RAGCapabilitiesResponse(
        supported_extensions=sorted(SUPPORTED_DOCUMENT_EXTENSIONS),
        max_upload_bytes=MAX_UPLOAD_BYTES,
        sandbox_max_pages=SANDBOX_MAX_PAGES,
        engines={
            "speed": {"pdf": "pypdf"},
            "quality": has_quality_pdf_engines(),
            "office": ["docx-ooxml", "openpyxl", "python-pptx"],
        },
        llama_parse_ocr_enabled=bool(settings.LLAMA_CLOUD_API_KEY),
        embedding_profile=embedding_profile,
    )


@router.get("/departments", response_model=List[DepartmentResponse])
def get_departments(
    tenant: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    """List Knowledge Vault departments for the authenticated organization."""
    return list_departments(db, org_id=tenant.org_id, is_admin=tenant.is_admin)


@router.post("/departments", response_model=DepartmentResponse)
def create_vault_department(
    payload: DepartmentCreate,
    tenant: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    """Create a custom Knowledge Vault department for the authenticated organization."""
    return create_department(
        db, org_id=tenant.org_id, payload=payload, is_admin=tenant.is_admin
    )


@router.get("/documents", response_model=VaultDocumentListResponse)
def get_documents(
    q: Optional[str] = Query(default=None, max_length=200),
    department_id: Optional[UUID] = Query(default=None),
    scope_type: Optional[Literal["vault", "thread"]] = Query(default=None),
    status: Optional[str] = Query(default=None),
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=50, ge=1, le=200),
    tenant: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    """List indexed Knowledge Vault or thread documents scoped to the organization."""
    return list_documents(
        db,
        org_id=tenant.org_id,
        is_admin=tenant.is_admin,
        q=q,
        department_id=department_id,
        scope_type=scope_type,
        status=status,
        skip=skip,
        limit=limit,
    )


@router.patch("/documents/{doc_id}", response_model=VaultDocumentResponse)
def patch_document(
    doc_id: UUID,
    payload: VaultDocumentUpdate,
    tenant: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    """Reassign a document's Knowledge Vault department or visibility."""
    updated = update_document(db, doc_id=doc_id, tenant=tenant, payload=payload)
    if not updated:
        raise HTTPException(status_code=404, detail="Document not found")
    return updated


@router.delete("/documents/{doc_id}")
def remove_document(
    doc_id: UUID,
    tenant: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    """Delete a Knowledge Vault or thread document and remove its PGVector embeddings."""
    creds = resolve_org_credentials(db, tenant.org_id)
    deleted = delete_document(db, doc_id=doc_id, tenant=tenant, creds=creds)
    if not deleted:
        raise HTTPException(status_code=404, detail="Document not found")
    return {"detail": "Document deleted", "document_id": str(doc_id)}


@router.post("/demo-seed", response_model=DemoSeedResponse)
async def demo_seed_vault(
    tenant: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    """Idempotently index 3 realistic B2B Knowledge Vault sample documents for the org."""
    creds = resolve_org_credentials(db, tenant.org_id)

    def _run_seed() -> DemoSeedResponse:
        worker_db = SessionLocal()
        try:
            return seed_demo_documents(worker_db, tenant=tenant, creds=creds)
        finally:
            worker_db.close()

    try:
        return await asyncio.to_thread(_run_seed)
    except HTTPException:
        raise
    except AIBackendException as exc:
        raise exc.to_http_exception()
    except Exception as exc:
        logger.exception("Vault demo-seed failed for org %s", tenant.org_id)
        raise DocumentUploadError(
            redact_credentials(str(exc), creds), original_error=exc
        ).to_http_exception()


@router.post("/upload", response_model=RAGUploadResponse)
async def upload_document(
    file: UploadFile = File(..., description="Document file to upload."),
    conversation_id: Optional[str] = Form(
        default=None,
        description="Optional conversation ID for thread-scoped uploads. Omit for Knowledge Vault uploads.",
    ),
    scope_type: Optional[Literal["vault", "thread"]] = Form(
        default=None,
        description="Upload target scope: 'vault' or 'thread'.",
    ),
    department_id: Optional[str] = Form(
        default=None,
        description="Optional Knowledge Vault department UUID.",
    ),
    visibility: Literal["all_members", "admins_only"] = Form(
        default="all_members",
        description="Document visibility within the organization.",
    ),
    user_id: Optional[str] = Form(default=None),
    org_id: Optional[str] = Form(default=None),
    chunk_size: int = Form(
        default=500, ge=100, description="Chunk size in characters."
    ),
    chunk_overlap: int = Form(default=50, ge=0, description="Overlap between chunks."),
    parser_strategy: Literal["quality", "speed"] = Form(
        default="speed",
        description="Parser strategy: 'quality' (PyMuPDF + pdfplumber) or 'speed' (pypdf).",
    ),
    tenant: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    """Upload a document to a conversation thread or the organization's Knowledge Vault."""
    del user_id, org_id  # Authoritative identity comes strictly from TenantContext

    if chunk_overlap >= chunk_size:
        raise InvalidInputError(
            "chunk_overlap must be smaller than chunk_size."
        ).to_http_exception()

    if visibility == "admins_only" and not tenant.is_admin:
        raise UnauthorizedAccessError(
            "Admin-only document visibility"
        ).to_http_exception()

    content = await file.read()
    ext, mime_type = validate_upload_payload(file.filename, content)
    assert file.filename is not None

    has_conv_id = bool(conversation_id and conversation_id.strip())
    effective_scope: Literal["vault", "thread"] = (
        scope_type if scope_type is not None else ("thread" if has_conv_id else "vault")
    )
    if effective_scope == "thread" and not has_conv_id:
        raise InvalidInputError(
            ERROR_MESSAGES["INVALID_CONVERSATION_ID"]
        ).to_http_exception()

    conv_uuid: Optional[UUID] = None
    dept_uuid: Optional[UUID] = None
    conversation = None

    if effective_scope == "thread":
        assert conversation_id is not None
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

    if department_id and department_id.strip():
        try:
            dept_uuid = UUID(department_id)
        except ValueError:
            raise InvalidInputError("Invalid department_id format.").to_http_exception()
        validate_department_access(
            db, tenant.org_id, dept_uuid, is_admin=tenant.is_admin
        )

    creds = resolve_org_credentials(db, tenant.org_id)
    embedding_profile, dim = resolve_embedding_profile(creds)

    if effective_scope == "thread":
        assert conv_uuid is not None
        new_vector_index = build_vector_index_name(tenant.org_id, conv_uuid)
    else:
        new_vector_index = build_vault_vector_index(tenant.org_id, dim)

    sha256_hash = hashlib.sha256(content).hexdigest()
    duplicate = find_duplicate_document(
        db,
        org_id=tenant.org_id,
        scope_type=effective_scope,
        department_id=dept_uuid,
        conversation_id=conv_uuid,
        sha256_hash=sha256_hash,
        parser_strategy=parser_strategy,
        embedding_profile=embedding_profile,
    )
    if duplicate is not None:
        existing_doc, existing_vec_ids = duplicate
        if effective_scope == "thread" and conversation is not None:
            ChatHistoryService.update_conversation_rag(
                db,
                conversation.id,
                vector_index=existing_doc.vector_index,
                org_id=tenant.org_id,
            )
        return RAGUploadResponse(
            vector_index=existing_doc.vector_index,
            document_ids=existing_vec_ids,
            num_chunks=int(existing_doc.chunk_count or 0),
            conversation_id=str(conv_uuid) if conv_uuid else None,
            file_id=existing_doc.id,
            file_name=existing_doc.file_name,
            document_id=existing_doc.id,
            scope_type=effective_scope,
            department_id=existing_doc.department_id,
            visibility="admins_only"
            if existing_doc.visibility == "admins_only"
            else "all_members",
            page_count=existing_doc.page_count,
            parser_strategy=parser_strategy,
            embedding_profile=existing_doc.embedding_profile,
            duplicate=True,
            status=existing_doc.status,
            message="Duplicate document already indexed; returning existing record.",
        )

    tmp_path: Optional[str] = None
    try:
        with tempfile.NamedTemporaryFile(delete=False, suffix=ext) as tmp:
            tmp.write(content)
            tmp_path = tmp.name

        segments, page_count = await asyncio.to_thread(
            parse_uploaded_file_segments,
            tmp_path,
            parser_strategy,
            creds.is_sandbox,
        )

        doc_id = uuid.uuid4()
        chunk_meta: Dict[str, Any] = {
            "source": file.filename,
            "file_name": file.filename,
            "document_id": str(doc_id),
            "org_id": tenant.org_id,
            "scope_type": effective_scope,
            "visibility": visibility,
            "vector_index": new_vector_index,
        }
        if dept_uuid is not None:
            chunk_meta["department_id"] = str(dept_uuid)
        if conv_uuid is not None:
            chunk_meta["conversation_id"] = str(conv_uuid)

        chunks = chunk_segments(
            segments=segments,
            metadata=chunk_meta,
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

        vec_ids = await asyncio.to_thread(_index_chunks)

        try:
            now_utc = datetime.now(timezone.utc)
            summary_raw = " ".join(chunks[0].page_content.split())
            summary = summary_raw[:320] + ("..." if len(summary_raw) > 320 else "")

            db_doc = OrgDocument(
                id=doc_id,
                org_id=tenant.org_id,
                uploaded_by=tenant.user_id,
                department_id=dept_uuid,
                scope_type=effective_scope,
                conversation_id=conv_uuid,
                vector_index=new_vector_index,
                file_name=file.filename,
                extension=ext,
                mime_type=mime_type,
                byte_size=len(content),
                sha256_hash=sha256_hash,
                parser_strategy=parser_strategy,
                status="indexed",
                page_count=page_count,
                chunk_count=len(chunks),
                embedding_profile=embedding_profile,
                visibility=visibility,
                summary=summary,
                created_at=now_utc,
                updated_at=now_utc,
            )
            db.add(db_doc)
            db.flush()

            chunk_rows: List[OrgDocumentChunk] = []
            for idx, chunk in enumerate(chunks):
                meta = chunk.metadata or {}
                raw_page = meta.get("page_number")
                page_num = int(raw_page) if isinstance(raw_page, int) else None
                raw_heading = meta.get("section_heading")
                section_heading = (
                    str(raw_heading)[:512]
                    if isinstance(raw_heading, str) and raw_heading
                    else None
                )
                chunk_rows.append(
                    OrgDocumentChunk(
                        document_id=doc_id,
                        org_id=tenant.org_id,
                        department_id=dept_uuid,
                        conversation_id=conv_uuid,
                        vector_doc_id=vec_ids[idx] if idx < len(vec_ids) else None,
                        chunk_index=int(meta.get("chunk_index", idx)),
                        page_number=page_num,
                        section_heading=section_heading,
                        content=sanitize_pg_text(chunk.page_content),
                        created_at=now_utc,
                    )
                )
            db.add_all(chunk_rows)
            db.commit()
        except Exception:
            db.rollback()
            if vec_ids:
                try:
                    await asyncio.to_thread(rag.delete, vec_ids)
                except Exception:
                    logger.warning(
                        "Best-effort rollback vector cleanup failed for %s",
                        new_vector_index,
                    )
            raise

        if effective_scope == "thread" and conversation is not None:
            ChatHistoryService.update_conversation_rag(
                db,
                conversation.id,
                vector_index=new_vector_index,
                org_id=tenant.org_id,
            )

        return RAGUploadResponse(
            vector_index=new_vector_index,
            document_ids=vec_ids,
            num_chunks=len(chunks),
            conversation_id=str(conv_uuid) if conv_uuid else None,
            file_id=doc_id,
            file_name=file.filename,
            document_id=doc_id,
            scope_type=effective_scope,
            department_id=dept_uuid,
            visibility=visibility,
            page_count=page_count,
            parser_strategy=parser_strategy,
            embedding_profile=embedding_profile,
            duplicate=False,
            status="indexed",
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

        # Clean up mirrored OrgDocumentChunk / OrgDocument rows if present
        matching_chunks = (
            db.query(OrgDocumentChunk)
            .filter(
                OrgDocumentChunk.org_id == tenant.org_id,
                OrgDocumentChunk.conversation_id == conversation_id,
                OrgDocumentChunk.vector_doc_id.in_(request.document_ids),
            )
            .all()
        )
        affected_doc_ids = {c.document_id for c in matching_chunks}
        for chunk in matching_chunks:
            db.delete(chunk)
        db.flush()

        for doc_id in affected_doc_ids:
            remaining = (
                db.query(OrgDocumentChunk)
                .filter(OrgDocumentChunk.document_id == doc_id)
                .count()
            )
            if remaining == 0:
                db.query(OrgDocument).filter(
                    OrgDocument.id == doc_id,
                    OrgDocument.org_id == tenant.org_id,
                ).delete(synchronize_session=False)
        db.commit()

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
