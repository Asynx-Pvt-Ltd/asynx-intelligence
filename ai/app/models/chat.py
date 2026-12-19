import uuid
from datetime import datetime, timezone

from sqlalchemy import Column, String, DateTime, ForeignKey, JSON, Text, ARRAY, Boolean
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship

from app.core.db import Base


class Conversation(Base):
    """
    Represents a chat conversation.
    """
    __tablename__ = "chat_conversations"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    title = Column(String(255), nullable=False)
    
    user_id = Column(String(255), nullable=False, index=True)
    org_id = Column(String(255), nullable=False, index=True)
    
    vector_index = Column(String(255), nullable=True, index=True)
    model_name = Column(String(255), nullable=True, index=True)
    is_draft = Column(Boolean, default=True, nullable=False, index=True)
    
    created_at = Column(
        DateTime, default=lambda: datetime.now(timezone.utc), nullable=False
    )
    updated_at = Column(
        DateTime,
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    messages = relationship("ConversationMessage", back_populates="conversation", cascade="all, delete-orphan")


class ConversationMessage(Base):
    """
    Represents a single message within a conversation.
    """
    __tablename__ = "chat_conversation_messages"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    conversation_id = Column(UUID(as_uuid=True), ForeignKey("chat_conversations.id", ondelete="CASCADE"), nullable=False, index=True)
    role = Column(String(50), nullable=False)  # "system", "user", "assistant"
    content = Column(Text, nullable=False)
    attached_files = Column(JSON, nullable=True)
    model_name = Column(String(255), nullable=True)
    reasoning_content = Column(Text, nullable=True)
    usage = Column(JSON, nullable=True)  # stores token usage as JSONB
    sources = Column(JSON, nullable=True)  # stores retrieved citation sources
    created_at = Column(
        DateTime, default=lambda: datetime.now(timezone.utc), nullable=False
    )

    conversation = relationship("Conversation", back_populates="messages")