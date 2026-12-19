"""Knowledge Vault service: validation, deduplication, department seeding, and hybrid RRF search."""

import hashlib
import logging
import re
import threading
import uuid
from dataclasses import dataclass
from datetime import datetime, timezone
from typing import Any, Dict, List, Literal, Optional, Sequence, Tuple
from uuid import UUID

from fastapi import HTTPException
from langchain_core.documents import Document
from sqlalchemy import func, or_, text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.api.deps import TenantContext
from app.core.config import settings
from app.core.exceptions import (
    InvalidInputError,
    UnauthorizedAccessError,
)
from app.core.org_ai_config import OrgResolvedCredentials
from app.core.rag.chunker import chunk_segments, sanitize_pg_text
from app.core.rag.dependencies import get_embedding_model, get_rag
from app.core.rag.parsers import (
    OFFICE_DOCUMENT_EXTENSIONS,
    SUPPORTED_DOCUMENT_EXTENSIONS,
    TEXT_DOCUMENT_EXTENSIONS,
    ParsedSegment,
    parse_document_segments,
)
from app.core.rag.parsers.base import PageLimitExceededError
from app.core.rate_limit import consume_sandbox_quota
from app.models.document import OrgDepartment, OrgDocument, OrgDocumentChunk
from app.schemas.rag import (
    DemoSeedResponse,
    DepartmentCreate,
    DepartmentResponse,
    SourceCitation,
    VaultDocumentListResponse,
    VaultDocumentResponse,
    VaultDocumentUpdate,
)

logger = logging.getLogger(__name__)

MAX_UPLOAD_BYTES = 25 * 1024 * 1024  # 25 MB
SANDBOX_MAX_PAGES = 40
_RRF_K = 60

_KNOWN_EMBEDDING_DIMS: Dict[str, int] = {
    "text-embedding-3-small": 1536,
    "text-embedding-3-large": 3072,
    "text-embedding-ada-002": 1536,
    "nomic-embed-text": 768,
    "nomic-embed-text:latest": 768,
    "mxbai-embed-large": 1024,
    "all-minilm": 384,
    "bge-large-en-v1.5": 1024,
    "bge-base-en-v1.5": 768,
    "bge-small-en-v1.5": 384,
}

_EMBEDDING_DIM_CACHE: Dict[Tuple[str, str, str], int] = {}
_EMBEDDING_DIM_LOCK = threading.Lock()

_MIME_TYPES: Dict[str, str] = {
    ".pdf": "application/pdf",
    ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    ".pptx": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    ".txt": "text/plain",
    ".md": "text/markdown",
    ".markdown": "text/markdown",
    ".csv": "text/csv",
    ".json": "application/json",
    ".log": "text/plain",
    ".yml": "application/yaml",
    ".yaml": "application/yaml",
}

_DEFAULT_DEPARTMENTS: Tuple[Dict[str, str], ...] = (
    {
        "name": "General",
        "slug": "general",
        "description": "Company-wide knowledge, handbooks, and shared briefs",
        "color_token": "slate",
    },
    {
        "name": "Legal & Compliance",
        "slug": "legal-compliance",
        "description": "MSAs, DPAs, vendor contracts, and regulatory policies",
        "color_token": "violet",
    },
    {
        "name": "Finance & Ops",
        "slug": "finance-ops",
        "description": "Financial schedules, procurement terms, and SLA metrics",
        "color_token": "emerald",
    },
    {
        "name": "Engineering",
        "slug": "engineering",
        "description": "Architecture specs, security runbooks, and technical controls",
        "color_token": "blue",
    },
    {
        "name": "HR & Policy",
        "slug": "hr-policy",
        "description": "Employee handbooks, onboarding guides, and internal policies",
        "color_token": "amber",
    },
    {
        "name": "Sales & RFPs",
        "slug": "sales-rfps",
        "description": "Enterprise RFPs, security questionnaires, and enablement docs",
        "color_token": "rose",
    },
)


def _slugify(name: str) -> str:
    """Convert a department name into a URL-safe slug."""
    slug = re.sub(r"[^a-z0-9]+", "-", name.strip().lower()).strip("-")
    return slug[:120] or "department"


def validate_upload_payload(filename: Optional[str], content: bytes) -> Tuple[str, str]:
    """Validate file size, extension, and magic-byte signature for uploaded files."""
    if len(content) > MAX_UPLOAD_BYTES:
        raise HTTPException(
            status_code=413,
            detail=f"File exceeds maximum upload size of {MAX_UPLOAD_BYTES // (1024 * 1024)} MB.",
        )

    if not filename:
        raise InvalidInputError("Uploaded file must include a filename.").to_http_exception()

    ext = ("." + filename.rsplit(".", 1)[-1].lower()) if "." in filename else ""
    if ext == ".doc":
        raise InvalidInputError(
            "Legacy .doc files are not supported. Please convert to .docx or .pdf."
        ).to_http_exception()

    if ext not in SUPPORTED_DOCUMENT_EXTENSIONS:
        supported = ", ".join(sorted(SUPPORTED_DOCUMENT_EXTENSIONS))
        raise InvalidInputError(
            f"Unsupported file type '{ext or 'unknown'}'. Supported formats: {supported}."
        ).to_http_exception()

    if not content:
        raise InvalidInputError("Uploaded file is empty.").to_http_exception()

    if ext == ".pdf":
        if not content.lstrip()[:5] == b"%PDF-":
            raise InvalidInputError(
                "Invalid PDF file: missing %PDF- header signature."
            ).to_http_exception()
    elif ext in OFFICE_DOCUMENT_EXTENSIONS:
        if content[:4] != b"PK\x03\x04":
            raise InvalidInputError(
                f"Invalid {ext} file: expected OOXML ZIP signature."
            ).to_http_exception()
    elif ext in TEXT_DOCUMENT_EXTENSIONS:
        if b"\x00" in content[:8192]:
            raise InvalidInputError(
                "Invalid text file: binary NUL bytes detected."
            ).to_http_exception()
        try:
            content.decode("utf-8")
        except UnicodeDecodeError as exc:
            raise InvalidInputError(
                "Text files must be valid UTF-8 encoded."
            ).to_http_exception() from exc

    return ext, _MIME_TYPES.get(ext, "application/octet-stream")


def resolve_embedding_profile(creds: OrgResolvedCredentials) -> Tuple[str, int]:
    """Return ``(embedding_profile_string, vector_dimension)`` for an organization."""
    if creds.embedding_provider == "private":
        provider = "private"
        model = creds.private_embedding_model or settings.PRIVATE_EMBEDDING_MODEL
        base_url = (
            creds.private_embedding_base_url
            or creds.private_llm_base_url
            or settings.PRIVATE_EMBEDDING_BASE_URL
            or ""
        )
    else:
        provider = "openai"
        model = "text-embedding-3-small"
        base_url = ""

    normalized = model.strip().lower()
    short_name = normalized.rsplit("/", 1)[-1]
    known_dim = _KNOWN_EMBEDDING_DIMS.get(normalized) or _KNOWN_EMBEDDING_DIMS.get(
        short_name
    )
    if known_dim is not None:
        return f"{provider}:{model}:{known_dim}", known_dim

    cache_key = (provider, model, base_url)
    with _EMBEDDING_DIM_LOCK:
        cached = _EMBEDDING_DIM_CACHE.get(cache_key)
    if cached is not None:
        return f"{provider}:{model}:{cached}", cached

    embedder = get_embedding_model(creds=creds)
    dim = len(embedder.embed_query("dimension probe"))
    with _EMBEDDING_DIM_LOCK:
        _EMBEDDING_DIM_CACHE[cache_key] = dim
    return f"{provider}:{model}:{dim}", dim


def build_vault_vector_index(org_id: str, dim: int) -> str:
    """Build the org-scoped Knowledge Vault PGVector collection name."""
    return f"org_{org_id}_vault_{dim}"


def _dept_to_response(dept: OrgDepartment, doc_count: int = 0) -> DepartmentResponse:
    return DepartmentResponse(
        id=dept.id,
        org_id=dept.org_id,
        name=dept.name,
        slug=dept.slug,
        description=dept.description,
        color_token=dept.color_token,
        visibility="admins_only" if dept.visibility == "admins_only" else "all_members",
        document_count=doc_count,
        created_at=dept.created_at,
    )


def _doc_to_response(
    doc: OrgDocument, department_name: Optional[str] = None
) -> VaultDocumentResponse:
    return VaultDocumentResponse(
        id=doc.id,
        org_id=doc.org_id,
        uploaded_by=doc.uploaded_by,
        department_id=doc.department_id,
        department_name=department_name
        if department_name is not None
        else (doc.department.name if doc.department else None),
        scope_type="thread" if doc.scope_type == "thread" else "vault",
        conversation_id=doc.conversation_id,
        vector_index=doc.vector_index,
        file_name=doc.file_name,
        extension=doc.extension,
        mime_type=doc.mime_type,
        byte_size=int(doc.byte_size or 0),
        sha256_hash=doc.sha256_hash,
        parser_strategy=doc.parser_strategy,
        status=doc.status,
        error_message=doc.error_message,
        page_count=doc.page_count,
        chunk_count=int(doc.chunk_count or 0),
        embedding_profile=doc.embedding_profile,
        visibility="admins_only" if doc.visibility == "admins_only" else "all_members",
        summary=doc.summary,
        created_at=doc.created_at,
        updated_at=doc.updated_at,
    )


def ensure_default_departments(db: Session, org_id: str) -> List[OrgDepartment]:
    """Lazily seed default Knowledge Vault departments for an organization."""
    existing = (
        db.query(OrgDepartment)
        .filter(OrgDepartment.org_id == org_id)
        .order_by(OrgDepartment.created_at.asc(), OrgDepartment.name.asc())
        .all()
    )
    if existing:
        return existing

    created = [
        OrgDepartment(
            org_id=org_id,
            name=item["name"],
            slug=item["slug"],
            description=item["description"],
            color_token=item["color_token"],
            visibility="all_members",
        )
        for item in _DEFAULT_DEPARTMENTS
    ]
    try:
        db.add_all(created)
        db.commit()
    except IntegrityError:
        db.rollback()

    return (
        db.query(OrgDepartment)
        .filter(OrgDepartment.org_id == org_id)
        .order_by(OrgDepartment.created_at.asc(), OrgDepartment.name.asc())
        .all()
    )


def list_departments(
    db: Session, org_id: str, is_admin: bool
) -> List[DepartmentResponse]:
    """Return org departments with indexed Vault document counts in a single aggregate query."""
    depts = ensure_default_departments(db, org_id)

    count_query = db.query(
        OrgDocument.department_id,
        func.count(OrgDocument.id),
    ).filter(
        OrgDocument.org_id == org_id,
        OrgDocument.scope_type == "vault",
        OrgDocument.status == "indexed",
    )
    if not is_admin:
        count_query = count_query.filter(OrgDocument.visibility == "all_members")

    counts = {
        dept_id: int(cnt)
        for dept_id, cnt in count_query.group_by(OrgDocument.department_id).all()
        if dept_id is not None
    }

    visible_depts = [
        d for d in depts if is_admin or d.visibility == "all_members"
    ]
    return [_dept_to_response(d, counts.get(d.id, 0)) for d in visible_depts]


def create_department(
    db: Session,
    org_id: str,
    payload: DepartmentCreate,
    is_admin: bool,
) -> DepartmentResponse:
    """Create a custom Knowledge Vault department scoped to ``org_id``."""
    if payload.visibility == "admins_only" and not is_admin:
        raise UnauthorizedAccessError(
            "Admin-only department visibility"
        ).to_http_exception()

    ensure_default_departments(db, org_id)
    base_slug = _slugify(payload.name)
    existing_slugs = {
        row[0]
        for row in db.query(OrgDepartment.slug)
        .filter(OrgDepartment.org_id == org_id)
        .all()
    }
    slug = base_slug
    suffix = 2
    while slug in existing_slugs:
        slug = f"{base_slug[:110]}-{suffix}"
        suffix += 1

    dept = OrgDepartment(
        org_id=org_id,
        name=payload.name.strip(),
        slug=slug,
        description=payload.description.strip() if payload.description else None,
        color_token=payload.color_token or "blue",
        visibility=payload.visibility,
    )
    db.add(dept)
    db.commit()
    db.refresh(dept)
    return _dept_to_response(dept, 0)


def validate_department_access(
    db: Session,
    org_id: str,
    department_id: UUID,
    is_admin: bool,
) -> OrgDepartment:
    """Load an org-owned department and verify visibility permissions."""
    dept = (
        db.query(OrgDepartment)
        .filter(OrgDepartment.id == department_id, OrgDepartment.org_id == org_id)
        .first()
    )
    if not dept:
        raise InvalidInputError("Department not found in organization.").to_http_exception()
    if dept.visibility == "admins_only" and not is_admin:
        raise UnauthorizedAccessError("Department").to_http_exception()
    return dept


def find_duplicate_document(
    db: Session,
    *,
    org_id: str,
    scope_type: Literal["vault", "thread"],
    department_id: Optional[UUID],
    conversation_id: Optional[UUID],
    sha256_hash: str,
    parser_strategy: str,
    embedding_profile: str,
) -> Optional[Tuple[OrgDocument, List[str]]]:
    """Return an existing indexed document and its vector IDs if exact content/config matches."""
    query = db.query(OrgDocument).filter(
        OrgDocument.org_id == org_id,
        OrgDocument.scope_type == scope_type,
        OrgDocument.sha256_hash == sha256_hash,
        OrgDocument.parser_strategy == parser_strategy,
        OrgDocument.embedding_profile == embedding_profile,
        OrgDocument.status == "indexed",
    )
    if scope_type == "vault":
        if department_id is None:
            query = query.filter(OrgDocument.department_id.is_(None))
        else:
            query = query.filter(OrgDocument.department_id == department_id)
    else:
        query = query.filter(OrgDocument.conversation_id == conversation_id)

    existing = query.order_by(OrgDocument.created_at.desc()).first()
    if not existing:
        return None

    vector_ids = [
        row[0]
        for row in db.query(OrgDocumentChunk.vector_doc_id)
        .filter(
            OrgDocumentChunk.document_id == existing.id,
            OrgDocumentChunk.vector_doc_id.isnot(None),
        )
        .order_by(OrgDocumentChunk.chunk_index.asc())
        .all()
    ]
    return existing, vector_ids


def ingest_parsed_segments(
    db: Session,
    *,
    org_id: str,
    uploaded_by: str,
    creds: OrgResolvedCredentials,
    segments: Sequence[ParsedSegment],
    file_name: str,
    extension: str,
    mime_type: str,
    byte_size: int,
    sha256_hash: str,
    parser_strategy: Literal["quality", "speed"],
    scope_type: Literal["vault", "thread"],
    vector_index: str,
    embedding_profile: str,
    department_id: Optional[UUID] = None,
    conversation_id: Optional[UUID] = None,
    visibility: Literal["all_members", "admins_only"] = "all_members",
    page_count: Optional[int] = None,
    chunk_size: int = 500,
    chunk_overlap: int = 50,
    consume_quota: bool = True,
) -> Tuple[OrgDocument, List[str]]:
    """Chunk, embed into PGVector, and persist OrgDocument + OrgDocumentChunk rows."""
    doc_id = uuid.uuid4()
    chunk_metadata: Dict[str, Any] = {
        "source": file_name,
        "file_name": file_name,
        "document_id": str(doc_id),
        "org_id": org_id,
        "scope_type": scope_type,
        "visibility": visibility,
        "vector_index": vector_index,
    }
    if department_id is not None:
        chunk_metadata["department_id"] = str(department_id)
    if conversation_id is not None:
        chunk_metadata["conversation_id"] = str(conversation_id)

    chunks = chunk_segments(
        segments=segments,
        metadata=chunk_metadata,
        chunk_size=chunk_size,
        chunk_overlap=chunk_overlap,
    )
    if not chunks:
        raise InvalidInputError(
            "No extractable text found in the uploaded file."
        ).to_http_exception()

    rag = get_rag(creds)
    if consume_quota and creds.is_sandbox:
        consume_sandbox_quota(db, org_id, "pdf")

    now_utc = datetime.now(timezone.utc)
    summary_raw = " ".join(chunks[0].page_content.split())
    summary = summary_raw[:320] + ("..." if len(summary_raw) > 320 else "")

    db_doc = OrgDocument(
        id=doc_id,
        org_id=org_id,
        uploaded_by=uploaded_by,
        department_id=department_id,
        scope_type=scope_type,
        conversation_id=conversation_id,
        vector_index=vector_index,
        file_name=file_name,
        extension=extension,
        mime_type=mime_type,
        byte_size=byte_size,
        sha256_hash=sha256_hash,
        parser_strategy=parser_strategy,
        status="processing",
        page_count=page_count,
        chunk_count=0,
        embedding_profile=embedding_profile,
        visibility=visibility,
        summary=summary,
        created_at=now_utc,
        updated_at=now_utc,
    )
    db.add(db_doc)
    db.flush()

    try:
        rag.init_db(collection_name=vector_index)
        vector_doc_ids = rag.add_documents(chunks)
    except Exception as exc:
        db.rollback()
        raise exc

    chunk_rows: List[OrgDocumentChunk] = []
    for idx, chunk in enumerate(chunks):
        vec_id = vector_doc_ids[idx] if idx < len(vector_doc_ids) else None
        meta = chunk.metadata or {}
        raw_page = meta.get("page_number")
        page_num = int(raw_page) if isinstance(raw_page, int) else None
        raw_heading = meta.get("section_heading")
        section_heading = (
            str(raw_heading)[:512] if isinstance(raw_heading, str) and raw_heading else None
        )
        chunk_rows.append(
            OrgDocumentChunk(
                document_id=doc_id,
                org_id=org_id,
                department_id=department_id,
                conversation_id=conversation_id,
                vector_doc_id=vec_id,
                chunk_index=int(meta.get("chunk_index", idx)),
                page_number=page_num,
                section_heading=section_heading,
                content=sanitize_pg_text(chunk.page_content),
                created_at=now_utc,
            )
        )

    db.add_all(chunk_rows)
    db_doc.status = "indexed"
    db_doc.chunk_count = len(chunk_rows)
    db_doc.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(db_doc)
    return db_doc, vector_doc_ids


def parse_uploaded_file_segments(
    file_path: str,
    parser_strategy: Literal["quality", "speed"],
    is_sandbox: bool,
) -> Tuple[List[ParsedSegment], Optional[int]]:
    """Parse an uploaded file on disk while enforcing Sandbox page/slide limits."""
    max_pages = SANDBOX_MAX_PAGES if is_sandbox else None
    try:
        segments, _fmt, meta = parse_document_segments(
            file_path=file_path,
            strategy=parser_strategy,
            config={"max_pages": max_pages} if max_pages is not None else None,
        )
    except PageLimitExceededError as exc:
        raise InvalidInputError(
            f"{exc} Configure your own API keys in Organization Settings for documents larger than {SANDBOX_MAX_PAGES} pages."
        ).to_http_exception() from exc

    page_count = meta.get("page_count")
    if is_sandbox and isinstance(page_count, int) and page_count > SANDBOX_MAX_PAGES:
        raise InvalidInputError(
            f"Sandbox mode supports documents up to {SANDBOX_MAX_PAGES} pages (received {page_count})."
        ).to_http_exception()

    return segments, page_count if isinstance(page_count, int) else None


def list_documents(
    db: Session,
    *,
    org_id: str,
    is_admin: bool,
    q: Optional[str] = None,
    department_id: Optional[UUID] = None,
    scope_type: Optional[Literal["vault", "thread"]] = None,
    status: Optional[str] = None,
    skip: int = 0,
    limit: int = 50,
) -> VaultDocumentListResponse:
    """List Knowledge Vault / thread documents with strict org and visibility isolation."""
    query = (
        db.query(OrgDocument, OrgDepartment.name)
        .outerjoin(OrgDepartment, OrgDocument.department_id == OrgDepartment.id)
        .filter(OrgDocument.org_id == org_id)
    )

    if not is_admin:
        query = query.filter(
            OrgDocument.visibility == "all_members",
            or_(
                OrgDepartment.id.is_(None),
                OrgDepartment.visibility == "all_members",
            ),
        )

    if department_id is not None:
        query = query.filter(OrgDocument.department_id == department_id)
    if scope_type is not None:
        query = query.filter(OrgDocument.scope_type == scope_type)
    if status is not None:
        query = query.filter(OrgDocument.status == status)
    if q and q.strip():
        pattern = f"%{q.strip()}%"
        query = query.filter(
            or_(
                OrgDocument.file_name.ilike(pattern),
                OrgDocument.summary.ilike(pattern),
            )
        )

    total = query.count()
    rows = (
        query.order_by(OrgDocument.updated_at.desc())
        .offset(skip)
        .limit(limit)
        .all()
    )

    return VaultDocumentListResponse(
        items=[_doc_to_response(doc, dept_name) for doc, dept_name in rows],
        total=total,
        skip=skip,
        limit=limit,
    )


def update_document(
    db: Session,
    *,
    doc_id: UUID,
    tenant: TenantContext,
    payload: VaultDocumentUpdate,
) -> Optional[VaultDocumentResponse]:
    """Reassign department or update visibility on an org-owned document."""
    doc = (
        db.query(OrgDocument)
        .filter(OrgDocument.id == doc_id, OrgDocument.org_id == tenant.org_id)
        .first()
    )
    if not doc:
        return None

    if doc.visibility == "admins_only" and not tenant.is_admin:
        raise UnauthorizedAccessError("Document").to_http_exception()

    if payload.visibility is not None:
        if payload.visibility == "admins_only" and not tenant.is_admin:
            raise UnauthorizedAccessError(
                "Admin-only document visibility"
            ).to_http_exception()
        doc.visibility = payload.visibility

    if payload.clear_department:
        doc.department_id = None
    elif payload.department_id is not None:
        validate_department_access(
            db, tenant.org_id, payload.department_id, is_admin=tenant.is_admin
        )
        doc.department_id = payload.department_id

    db.query(OrgDocumentChunk).filter(
        OrgDocumentChunk.document_id == doc.id,
        OrgDocumentChunk.org_id == tenant.org_id,
    ).update({"department_id": doc.department_id}, synchronize_session=False)

    doc.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(doc)
    dept_name = doc.department.name if doc.department else None
    return _doc_to_response(doc, dept_name)


def delete_document(
    db: Session,
    *,
    doc_id: UUID,
    tenant: TenantContext,
    creds: OrgResolvedCredentials,
) -> bool:
    """Delete an OrgDocument, its chunks, and its PGVector vectors."""
    doc = (
        db.query(OrgDocument)
        .filter(OrgDocument.id == doc_id, OrgDocument.org_id == tenant.org_id)
        .first()
    )
    if not doc:
        return False

    if doc.visibility == "admins_only" and not tenant.is_admin:
        raise UnauthorizedAccessError("Document").to_http_exception()
    if doc.scope_type == "thread" and doc.uploaded_by != tenant.user_id and not tenant.is_admin:
        raise UnauthorizedAccessError("Document").to_http_exception()

    vector_index = doc.vector_index
    vector_doc_ids = [
        row[0]
        for row in db.query(OrgDocumentChunk.vector_doc_id)
        .filter(
            OrgDocumentChunk.document_id == doc.id,
            OrgDocumentChunk.org_id == tenant.org_id,
            OrgDocumentChunk.vector_doc_id.isnot(None),
        )
        .all()
    ]

    db.delete(doc)
    db.commit()

    if vector_doc_ids and vector_index.startswith(f"org_{tenant.org_id}_"):
        try:
            rag = get_rag(creds)
            rag.init_db(collection_name=vector_index)
            rag.delete(vector_doc_ids)
        except Exception as exc:
            logger.warning(
                "Best-effort vector deletion failed for doc %s in %s: %s",
                doc_id,
                vector_index,
                exc,
            )

    return True


_DEMO_SEED_DOCS: Tuple[Dict[str, str], ...] = (
    {
        "department_slug": "finance-ops",
        "file_name": "Q4_Enterprise_Procurement_and_SLA_Schedule.md",
        "content": (
            "# Q4 Enterprise Procurement & SLA Schedule\n\n"
            "## Commercial Payment & Renewal Terms\n"
            "All enterprise annual subscriptions are billed annually in advance on Net-45 payment terms. "
            "Multi-year renewals carry a contractual price-uplift cap of 4.0% per renewal term provided renewal notice is received 45 days prior to expiration.\n\n"
            "## Service Level Agreement (SLA) & Uptime Credits\n"
            "Asynx guarantees 99.95% monthly API availability measured across core inference and Knowledge Vault retrieval endpoints. "
            "If monthly uptime falls between 99.0% and 99.95%, customers receive a 10% service credit; below 99.0% triggers a 25% service credit applied to the next invoice.\n\n"
            "## Vendor Onboarding & Purchase Order Thresholds\n"
            "Software purchases exceeding $25,000 require Finance VP sign-off and SOC 2 Type II attestation prior to PO issuance."
        ),
    },
    {
        "department_slug": "legal-compliance",
        "file_name": "Acme_Master_Services_Agreement_and_DPA_2026.md",
        "content": (
            "# Master Services Agreement & Data Processing Addendum (2026)\n\n"
            "## Zero Data Retention & AI Training Prohibition\n"
            "Provider shall process Customer Content strictly to deliver the Services for Customer's organization. "
            "Provider will never use Customer prompts, uploaded documents, or Knowledge Vault embeddings to train or fine-tune foundation models.\n\n"
            "## Limitation of Liability\n"
            "Except for breaches of confidentiality, IP indemnification, or willful misconduct, each party's aggregate liability is capped at two times (2x) the total fees paid or payable in the twelve (12) months preceding the claim.\n\n"
            "## Security Incident Notification & Subprocessors\n"
            "Provider maintains SOC 2 Type II certification and notifies Customer without undue delay, and no later than seventy-two (72) hours, after confirming a personal data breach. "
            "Cross-border transfers rely on the EU Standard Contractual Clauses (Module 2)."
        ),
    },
    {
        "department_slug": "engineering",
        "file_name": "Asynx_Zero_Retention_Architecture_Runbook.md",
        "content": (
            "# Asynx Zero-Retention & Tenant Isolation Architecture Runbook\n\n"
            "## Multi-Tenant Data & Vector Isolation\n"
            "Every organization operates inside a strict tenant boundary keyed by org_id. "
            "Knowledge Vault vectors are partitioned into dimension-matched PGVector collections named org_{org_id}_vault_{dim}, while thread attachments use org_{org_id}_conv_{conversation_id}. "
            "All relational queries enforce org_id predicates and role-based visibility checks (all_members vs admins_only).\n\n"
            "## Credential Custody & Encryption\n"
            "Bring-Your-Own-Key (BYOK) provider secrets are encrypted at rest using Fernet symmetric AES encryption before database persistence and redacted from all error telemetry.\n\n"
            "## Hybrid Search & Reciprocal Rank Fusion (RRF)\n"
            "Retrieval fuses dense PGVector cosine similarity with PostgreSQL GIN full-text search (tsvector + websearch_to_tsquery) via Reciprocal Rank Fusion (k=60) to ensure exact clause numbers, SKUs, and acronyms are retrieved alongside semantic matches."
        ),
    },
)


def seed_demo_documents(
    db: Session,
    *,
    tenant: TenantContext,
    creds: OrgResolvedCredentials,
) -> DemoSeedResponse:
    """Seed 3 realistic B2B Knowledge Vault documents across core departments idempotently."""
    depts = ensure_default_departments(db, tenant.org_id)
    dept_by_slug = {d.slug: d for d in depts}
    embedding_profile, dim = resolve_embedding_profile(creds)
    vector_index = build_vault_vector_index(tenant.org_id, dim)

    seeded_docs: List[VaultDocumentResponse] = []
    seeded_count = 0
    skipped_count = 0

    for item in _DEMO_SEED_DOCS:
        dept = dept_by_slug.get(item["department_slug"])
        dept_id = dept.id if dept else None
        raw_text = item["content"]
        raw_bytes = raw_text.encode("utf-8")
        sha256_hash = hashlib.sha256(raw_bytes).hexdigest()

        dup = find_duplicate_document(
            db,
            org_id=tenant.org_id,
            scope_type="vault",
            department_id=dept_id,
            conversation_id=None,
            sha256_hash=sha256_hash,
            parser_strategy="quality",
            embedding_profile=embedding_profile,
        )
        if dup is not None:
            existing_doc, _ = dup
            skipped_count += 1
            seeded_docs.append(
                _doc_to_response(existing_doc, dept.name if dept else None)
            )
            continue

        # Parse markdown sections cleanly into segments
        segments: List[ParsedSegment] = []
        current_heading: Optional[str] = None
        buf: List[str] = []
        for line in raw_text.splitlines():
            if line.startswith(("# ", "## ")):
                if buf:
                    segments.append(
                        ParsedSegment(
                            text="\n".join(buf).strip(),
                            page_number=1,
                            section_heading=current_heading,
                        )
                    )
                    buf.clear()
                current_heading = line.lstrip("#").strip()
            buf.append(line)
        if buf:
            segments.append(
                ParsedSegment(
                    text="\n".join(buf).strip(),
                    page_number=1,
                    section_heading=current_heading,
                )
            )

        doc, _vec_ids = ingest_parsed_segments(
            db,
            org_id=tenant.org_id,
            uploaded_by=tenant.user_id,
            creds=creds,
            segments=segments,
            file_name=item["file_name"],
            extension=".md",
            mime_type="text/markdown",
            byte_size=len(raw_bytes),
            sha256_hash=sha256_hash,
            parser_strategy="quality",
            scope_type="vault",
            vector_index=vector_index,
            embedding_profile=embedding_profile,
            department_id=dept_id,
            conversation_id=None,
            visibility="all_members",
            page_count=1,
            chunk_size=700,
            chunk_overlap=80,
            consume_quota=False,
        )
        seeded_count += 1
        seeded_docs.append(_doc_to_response(doc, dept.name if dept else None))

    return DemoSeedResponse(
        seeded_count=seeded_count,
        skipped_count=skipped_count,
        documents=seeded_docs,
    )


@dataclass
class _FusionCandidate:
    doc: Document
    rrf_score: float = 0.0


def _chunk_dedupe_key(doc: Document) -> Tuple[str, str]:
    """Generate a stable deduplication key matching PGVector chunks with FTS chunk rows."""
    meta = doc.metadata or {}
    doc_id = str(meta.get("document_id") or "")
    chunk_idx = meta.get("chunk_index")
    if doc_id and chunk_idx is not None:
        return ("doc_chunk", f"{doc_id}:{chunk_idx}")
    source = str(meta.get("file_name") or meta.get("source") or "")
    page = str(meta.get("page_number") or "")
    norm_prefix = " ".join(doc.page_content.split())[:160]
    digest = hashlib.sha1(norm_prefix.encode("utf-8", errors="ignore")).hexdigest()
    return ("text", f"{source}:{page}:{digest}")


def _fts_search_chunks(
    db: Session,
    *,
    org_id: str,
    is_admin: bool,
    query: str,
    conversation_id: Optional[UUID],
    department_ids: Sequence[UUID],
    document_ids: Sequence[UUID],
    limit: int,
) -> List[Tuple[OrgDocumentChunk, OrgDocument, Optional[str]]]:
    """Execute lexical FTS search over ``org_document_chunks`` with strict tenant isolation."""
    scope_filters = []
    if conversation_id is not None:
        scope_filters.append(OrgDocument.conversation_id == conversation_id)
    if department_ids:
        scope_filters.append(OrgDocument.department_id.in_(list(department_ids)))
    if document_ids:
        scope_filters.append(OrgDocument.id.in_(list(document_ids)))

    if not scope_filters:
        return []

    base_query = (
        db.query(OrgDocumentChunk, OrgDocument, OrgDepartment.name)
        .join(OrgDocument, OrgDocumentChunk.document_id == OrgDocument.id)
        .outerjoin(OrgDepartment, OrgDocument.department_id == OrgDepartment.id)
        .filter(
            OrgDocument.org_id == org_id,
            OrgDocumentChunk.org_id == org_id,
            OrgDocument.status == "indexed",
            or_(*scope_filters),
        )
    )

    if not is_admin:
        base_query = base_query.filter(
            OrgDocument.visibility == "all_members",
            or_(
                OrgDepartment.id.is_(None),
                OrgDepartment.visibility == "all_members",
            ),
        )

    dialect_name = db.bind.dialect.name if db.bind is not None else ""
    clean_query = sanitize_pg_text(query).strip()
    if not clean_query:
        return []

    if dialect_name == "postgresql":
        rows = (
            base_query.filter(text("org_document_chunks.tsv @@ websearch_to_tsquery('english', :fts_q)"))
            .params(fts_q=clean_query)
            .order_by(
                text("ts_rank_cd(org_document_chunks.tsv, websearch_to_tsquery('english', :fts_q)) DESC")
            )
            .limit(limit)
            .all()
        )
        return [(chunk, doc, dept_name) for chunk, doc, dept_name in rows]

    # SQLite fallback for unit tests
    tokens = [
        tok
        for tok in re.findall(r"[A-Za-z0-9_]{2,}", clean_query)
        if len(tok) >= 2
    ][:8]
    if not tokens:
        return []

    rows = (
        base_query.filter(
            or_(*(OrgDocumentChunk.content.ilike(f"%{tok}%") for tok in tokens))
        )
        .order_by(OrgDocumentChunk.chunk_index.asc())
        .limit(limit)
        .all()
    )
    return [(chunk, doc, dept_name) for chunk, doc, dept_name in rows]


def hybrid_retrieve_context(
    db: Session,
    *,
    tenant: TenantContext,
    creds: OrgResolvedCredentials,
    query: str,
    k: int,
    conversation_id: Optional[UUID] = None,
    conversation_vector_index: Optional[str] = None,
    department_ids: Sequence[UUID] = (),
    document_ids: Sequence[UUID] = (),
) -> Tuple[List[Document], List[SourceCitation]]:
    """Retrieve and fuse Dense PGVector + Postgres FTS chunks via Reciprocal Rank Fusion."""
    clean_query = sanitize_pg_text(query).strip()
    if k <= 0 or not clean_query:
        return [], []

    has_thread = bool(conversation_vector_index)
    has_vault = bool(department_ids or document_ids)
    if not has_thread and not has_vault:
        return [], []

    # Resolve authorized OrgDocuments for department_ids / document_ids / conversation_id
    doc_meta_map: Dict[str, Tuple[OrgDocument, Optional[str]]] = {}
    vault_docs_by_index: Dict[str, List[str]] = {}
    requested_doc_id_strs: set[str] = set()

    scope_preds = []
    if department_ids:
        scope_preds.append(OrgDocument.department_id.in_(list(department_ids)))
    if document_ids:
        scope_preds.append(OrgDocument.id.in_(list(document_ids)))
    if conversation_id is not None:
        scope_preds.append(OrgDocument.conversation_id == conversation_id)

    if scope_preds:
        doc_query = (
            db.query(OrgDocument, OrgDepartment.name)
            .outerjoin(OrgDepartment, OrgDocument.department_id == OrgDepartment.id)
            .filter(
                OrgDocument.org_id == tenant.org_id,
                OrgDocument.status == "indexed",
                or_(*scope_preds),
            )
        )
        if not tenant.is_admin:
            doc_query = doc_query.filter(
                OrgDocument.visibility == "all_members",
                or_(
                    OrgDepartment.id.is_(None),
                    OrgDepartment.visibility == "all_members",
                ),
            )

        for doc_row, dept_name in doc_query.all():
            doc_id_str = str(doc_row.id)
            doc_meta_map[doc_id_str] = (doc_row, dept_name)
            if (
                (department_ids and doc_row.department_id in department_ids)
                or (document_ids and doc_row.id in document_ids)
            ):
                requested_doc_id_strs.add(doc_id_str)
                if doc_row.scope_type == "vault":
                    vault_docs_by_index.setdefault(doc_row.vector_index, []).append(
                        doc_id_str
                    )

    dense_results: List[Document] = []
    candidate_k = max(k * 2, 12)

    if has_thread or vault_docs_by_index:
        rag = get_rag(creds)

        # 1) Thread vector collection search
        if conversation_vector_index:
            if not conversation_vector_index.startswith(f"org_{tenant.org_id}_"):
                raise UnauthorizedAccessError("Vector index")
            rag.init_db(collection_name=conversation_vector_index)
            thread_hits = rag.similarity_search(clean_query, k=candidate_k)
            for hit in thread_hits:
                meta = dict(hit.metadata or {})
                hit_doc_id = meta.get("document_id")
                if document_ids and str(hit_doc_id or "") not in requested_doc_id_strs:
                    continue
                if meta.get("org_id") and meta.get("org_id") != tenant.org_id:
                    continue
                dense_results.append(hit)

        # 2) Vault vector collection search scoped by org_id + authorized document_ids
        for vault_index, allowed_ids in vault_docs_by_index.items():
            if not vault_index.startswith(f"org_{tenant.org_id}_"):
                continue
            rag.init_db(collection_name=vault_index)
            filter_clause: Dict[str, Any] = {
                "org_id": tenant.org_id,
                "document_id": {"$in": allowed_ids},
            }
            vault_hits = rag.similarity_search(
                clean_query, k=candidate_k, filter=filter_clause
            )
            allowed_set = set(allowed_ids)
            for hit in vault_hits:
                meta = hit.metadata or {}
                if meta.get("org_id") != tenant.org_id:
                    continue
                if str(meta.get("document_id") or "") not in allowed_set:
                    continue
                dense_results.append(hit)

    # 3) Lexical PostgreSQL FTS search over org_document_chunks
    fts_rows = _fts_search_chunks(
        db,
        org_id=tenant.org_id,
        is_admin=tenant.is_admin,
        query=clean_query,
        conversation_id=conversation_id,
        department_ids=department_ids,
        document_ids=document_ids,
        limit=candidate_k,
    )

    fts_docs: List[Document] = []
    for chunk_row, doc_row, dept_name in fts_rows:
        doc_id_str = str(doc_row.id)
        if doc_id_str not in doc_meta_map:
            doc_meta_map[doc_id_str] = (doc_row, dept_name)
        fts_docs.append(
            Document(
                page_content=chunk_row.content,
                metadata={
                    "document_id": doc_id_str,
                    "org_id": doc_row.org_id,
                    "file_name": doc_row.file_name,
                    "source": doc_row.file_name,
                    "chunk_index": chunk_row.chunk_index,
                    "page_number": chunk_row.page_number,
                    "section_heading": chunk_row.section_heading,
                    "department_id": str(doc_row.department_id)
                    if doc_row.department_id
                    else None,
                    "department_name": dept_name,
                },
            )
        )

    # 4) Reciprocal Rank Fusion (RRF)
    fused: Dict[Tuple[str, str], _FusionCandidate] = {}

    for rank, doc in enumerate(dense_results, start=1):
        key = _chunk_dedupe_key(doc)
        entry = fused.get(key)
        if entry is None:
            entry = _FusionCandidate(doc=doc, rrf_score=0.0)
            fused[key] = entry
        entry.rrf_score += 1.0 / (_RRF_K + rank)

    for rank, doc in enumerate(fts_docs, start=1):
        key = _chunk_dedupe_key(doc)
        entry = fused.get(key)
        if entry is None:
            entry = _FusionCandidate(doc=doc, rrf_score=0.0)
            fused[key] = entry
        else:
            # Prefer richer provenance fields from FTS row if missing on dense hit
            merged_meta = dict(entry.doc.metadata or {})
            for field in (
                "document_id",
                "file_name",
                "page_number",
                "section_heading",
                "department_id",
                "department_name",
            ):
                if merged_meta.get(field) is None and (doc.metadata or {}).get(field) is not None:
                    merged_meta[field] = doc.metadata[field]
            entry.doc = Document(page_content=entry.doc.page_content, metadata=merged_meta)
        entry.rrf_score += 1.0 / (_RRF_K + rank)

    ranked = sorted(fused.values(), key=lambda c: c.rrf_score, reverse=True)[:k]

    final_docs: List[Document] = []
    citations: List[SourceCitation] = []
    for idx, candidate in enumerate(ranked, start=1):
        meta = dict(candidate.doc.metadata or {})
        doc_id_str = str(meta.get("document_id")) if meta.get("document_id") else None
        if doc_id_str and doc_id_str in doc_meta_map:
            doc_row, dept_name = doc_meta_map[doc_id_str]
            meta.setdefault("file_name", doc_row.file_name)
            if doc_row.department_id and not meta.get("department_id"):
                meta["department_id"] = str(doc_row.department_id)
            if dept_name and not meta.get("department_name"):
                meta["department_name"] = dept_name

        file_name = str(meta.get("file_name") or meta.get("source") or "Document")
        page_num = (
            int(meta["page_number"])
            if isinstance(meta.get("page_number"), int)
            else None
        )
        dept_id_str = (
            str(meta["department_id"]) if meta.get("department_id") else None
        )
        dept_name_str = (
            str(meta["department_name"]) if meta.get("department_name") else None
        )
        section_heading = (
            str(meta["section_heading"]) if meta.get("section_heading") else None
        )

        meta["citation_index"] = idx
        meta["file_name"] = file_name
        meta["rrf_score"] = round(candidate.rrf_score, 6)

        enriched_doc = Document(
            page_content=candidate.doc.page_content,
            metadata=meta,
        )
        final_docs.append(enriched_doc)

        collapsed = " ".join(candidate.doc.page_content.split())
        excerpt = collapsed[:280] + ("..." if len(collapsed) > 280 else "")
        citations.append(
            SourceCitation(
                index=idx,
                document_id=doc_id_str,
                file_name=file_name,
                page_number=page_num,
                department_id=dept_id_str,
                department_name=dept_name_str,
                section_heading=section_heading,
                excerpt=excerpt,
                score=round(candidate.rrf_score, 6),
            )
        )

    return final_docs, citations
