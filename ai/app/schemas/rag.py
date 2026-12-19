"""Pydantic schemas for RAG upload, Knowledge Vault, departments, and citations."""

from datetime import datetime
from typing import Any, Dict, List, Literal, Optional
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class SourceCitation(BaseModel):
    """Numbered source citation returned alongside grounded chat responses."""

    index: int
    document_id: Optional[str] = None
    file_name: str
    page_number: Optional[int] = None
    department_id: Optional[str] = None
    department_name: Optional[str] = None
    section_heading: Optional[str] = None
    excerpt: str
    score: Optional[float] = None


class RAGUploadResponse(BaseModel):
    vector_index: str
    document_ids: List[str]
    num_chunks: int
    conversation_id: Optional[str] = None
    file_id: UUID
    file_name: str
    document_id: Optional[UUID] = None
    scope_type: Literal["vault", "thread"] = "thread"
    department_id: Optional[UUID] = None
    visibility: Literal["all_members", "admins_only"] = "all_members"
    page_count: Optional[int] = None
    parser_strategy: Literal["quality", "speed"] = "speed"
    embedding_profile: Optional[str] = None
    duplicate: bool = False
    status: str = "indexed"
    message: str = "Documents uploaded and indexed successfully."


class RAGDeleteRequest(BaseModel):
    vector_index: str
    document_ids: List[str]


class RAGDeleteResponse(BaseModel):
    vector_index: str
    deleted_ids: List[str]
    message: str = "Documents deleted successfully."


class ConversationRAGUpdate(BaseModel):
    vector_index: str


class AttachedFile(BaseModel):
    file_id: UUID
    file_name: str
    document_ids: Optional[List[str]] = None


class DepartmentCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=120)
    description: Optional[str] = Field(default=None, max_length=500)
    color_token: Optional[str] = Field(default="blue", max_length=32)
    visibility: Literal["all_members", "admins_only"] = "all_members"


class DepartmentResponse(BaseModel):
    id: UUID
    org_id: str
    name: str
    slug: str
    description: Optional[str] = None
    color_token: Optional[str] = None
    visibility: Literal["all_members", "admins_only"] = "all_members"
    document_count: int = 0
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class VaultDocumentResponse(BaseModel):
    id: UUID
    org_id: str
    uploaded_by: str
    department_id: Optional[UUID] = None
    department_name: Optional[str] = None
    scope_type: Literal["vault", "thread"]
    conversation_id: Optional[UUID] = None
    vector_index: str
    file_name: str
    extension: str
    mime_type: Optional[str] = None
    byte_size: int
    sha256_hash: str
    parser_strategy: str
    status: str
    error_message: Optional[str] = None
    page_count: Optional[int] = None
    chunk_count: int
    embedding_profile: str
    visibility: Literal["all_members", "admins_only"]
    summary: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class VaultDocumentListResponse(BaseModel):
    items: List[VaultDocumentResponse]
    total: int
    skip: int
    limit: int


class VaultDocumentUpdate(BaseModel):
    department_id: Optional[UUID] = None
    clear_department: bool = False
    visibility: Optional[Literal["all_members", "admins_only"]] = None


class RAGCapabilitiesResponse(BaseModel):
    supported_extensions: List[str]
    max_upload_bytes: int
    sandbox_max_pages: int
    engines: Dict[str, Any]
    llama_parse_ocr_enabled: bool
    embedding_profile: str


class DemoSeedResponse(BaseModel):
    seeded_count: int
    skipped_count: int
    documents: List[VaultDocumentResponse]
