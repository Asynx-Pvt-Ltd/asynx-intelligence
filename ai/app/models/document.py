"""SQLAlchemy models for the Organization Knowledge Vault and hybrid RAG chunks."""

import uuid
from datetime import datetime, timezone

from sqlalchemy import (
    CHAR,
    BigInteger,
    Column,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship

from app.core.db import Base


class OrgDepartment(Base):
    """Organization-scoped Knowledge Vault department / collection."""

    __tablename__ = "org_departments"
    __table_args__ = (
        UniqueConstraint("org_id", "slug", name="uq_org_departments_org_slug"),
    )

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    org_id = Column(String(255), nullable=False, index=True)
    name = Column(String(120), nullable=False)
    slug = Column(String(120), nullable=False)
    description = Column(Text, nullable=True)
    color_token = Column(String(32), nullable=True)
    visibility = Column(
        String(32), nullable=False, default="all_members", server_default="all_members"
    )
    created_at = Column(
        DateTime, default=lambda: datetime.now(timezone.utc), nullable=False
    )

    documents = relationship("OrgDocument", back_populates="department")


class OrgDocument(Base):
    """Tracks uploaded Knowledge Vault and thread-scoped documents per organization."""

    __tablename__ = "org_documents"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    org_id = Column(String(255), nullable=False, index=True)
    uploaded_by = Column(String(255), nullable=False)
    department_id = Column(
        UUID(as_uuid=True),
        ForeignKey("org_departments.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    scope_type = Column(
        String(32), nullable=False, default="vault", server_default="vault"
    )
    conversation_id = Column(
        UUID(as_uuid=True),
        ForeignKey("chat_conversations.id", ondelete="CASCADE"),
        nullable=True,
        index=True,
    )
    vector_index = Column(String(255), nullable=False, index=True)
    file_name = Column(String(512), nullable=False)
    extension = Column(String(32), nullable=False)
    mime_type = Column(String(255), nullable=True)
    byte_size = Column(BigInteger, nullable=False, default=0, server_default="0")
    sha256_hash = Column(CHAR(64), nullable=False)
    parser_strategy = Column(
        String(32), nullable=False, default="speed", server_default="speed"
    )
    status = Column(
        String(32), nullable=False, default="indexed", server_default="indexed"
    )
    error_message = Column(Text, nullable=True)
    page_count = Column(Integer, nullable=True)
    chunk_count = Column(Integer, nullable=False, default=0, server_default="0")
    embedding_profile = Column(String(255), nullable=False)
    visibility = Column(
        String(32), nullable=False, default="all_members", server_default="all_members"
    )
    summary = Column(Text, nullable=True)
    created_at = Column(
        DateTime, default=lambda: datetime.now(timezone.utc), nullable=False
    )
    updated_at = Column(
        DateTime,
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    __table_args__ = (
        Index(
            "ix_org_documents_org_scope_updated",
            org_id,
            scope_type,
            updated_at.desc(),
        ),
        Index(
            "ix_org_documents_org_dept_updated",
            org_id,
            department_id,
            updated_at.desc(),
        ),
        Index("ix_org_documents_org_sha256", org_id, sha256_hash),
    )

    department = relationship("OrgDepartment", back_populates="documents")
    chunks = relationship(
        "OrgDocumentChunk",
        back_populates="document",
        cascade="all, delete-orphan",
    )


class OrgDocumentChunk(Base):
    """Stores parsed document chunks for PostgreSQL FTS hybrid search and citation provenance."""

    __tablename__ = "org_document_chunks"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    document_id = Column(
        UUID(as_uuid=True),
        ForeignKey("org_documents.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    org_id = Column(String(255), nullable=False, index=True)
    department_id = Column(
        UUID(as_uuid=True),
        ForeignKey("org_departments.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    conversation_id = Column(
        UUID(as_uuid=True),
        ForeignKey("chat_conversations.id", ondelete="CASCADE"),
        nullable=True,
        index=True,
    )
    vector_doc_id = Column(String(255), nullable=True, index=True)
    chunk_index = Column(Integer, nullable=False, default=0, server_default="0")
    page_number = Column(Integer, nullable=True)
    section_heading = Column(String(512), nullable=True)
    content = Column(Text, nullable=False)
    created_at = Column(
        DateTime, default=lambda: datetime.now(timezone.utc), nullable=False
    )

    __table_args__ = (
        Index("ix_org_document_chunks_org_doc", org_id, document_id),
    )

    document = relationship("OrgDocument", back_populates="chunks")
