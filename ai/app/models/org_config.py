"""SQLAlchemy models for per-organization AI configuration and daily sandbox usage."""

import uuid
from datetime import datetime, timezone

from sqlalchemy import Column, Date, DateTime, Integer, String, Text, UniqueConstraint
from sqlalchemy.dialects.postgresql import UUID

from app.core.db import Base


class OrganizationAIConfig(Base):
    """Stores encrypted BYOK credentials and private endpoint settings per organization."""

    __tablename__ = "organization_ai_configs"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    org_id = Column(String(255), unique=True, nullable=False, index=True)

    openai_api_key_encrypted = Column(Text, nullable=True)
    openai_api_key_mask = Column(String(32), nullable=True)
    openai_model = Column(String(255), nullable=True)
    anthropic_api_key_encrypted = Column(Text, nullable=True)
    anthropic_api_key_mask = Column(String(32), nullable=True)
    anthropic_base_url = Column(String(512), nullable=True)
    anthropic_model = Column(String(255), nullable=True)
    xai_api_key_encrypted = Column(Text, nullable=True)
    xai_api_key_mask = Column(String(32), nullable=True)
    xai_model = Column(String(255), nullable=True)

    private_llm_base_url = Column(String(512), nullable=True)
    private_llm_api_key_encrypted = Column(Text, nullable=True)
    private_llm_api_key_mask = Column(String(32), nullable=True)
    private_llm_model = Column(String(255), nullable=True)
    custom_endpoints_json = Column(Text, nullable=True)

    embedding_provider = Column(String(32), nullable=True)
    private_embedding_base_url = Column(String(512), nullable=True)
    private_embedding_model = Column(String(255), nullable=True)

    default_model = Column(String(255), nullable=True)
    updated_by = Column(String(255), nullable=True)

    created_at = Column(
        DateTime, default=lambda: datetime.now(timezone.utc), nullable=False
    )
    updated_at = Column(
        DateTime,
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False,
    )


class TenantDailyUsage(Base):
    """Tracks daily Sandbox chat and PDF upload usage per organization."""

    __tablename__ = "tenant_daily_usage"
    __table_args__ = (
        UniqueConstraint("org_id", "usage_date", name="uq_tenant_daily_usage_org_date"),
    )

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    org_id = Column(String(255), nullable=False, index=True)
    usage_date = Column(Date, nullable=False, index=True)
    chat_count = Column(Integer, nullable=False, default=0, server_default="0")
    pdf_count = Column(Integer, nullable=False, default=0, server_default="0")
    updated_at = Column(
        DateTime,
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False,
    )
