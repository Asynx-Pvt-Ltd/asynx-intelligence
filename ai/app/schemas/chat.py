"""Pydantic schemas for chat requests, responses, history, and search."""

from datetime import datetime
from typing import Any, Dict, List, Literal, Optional
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.rag import AttachedFile, SourceCitation


class Message(BaseModel):
    role: Literal["system", "user", "assistant"]
    content: str
    attached_files: Optional[List[AttachedFile]] = None


class ChatRequest(BaseModel):
    messages: List[Message]
    model_name: str = "gpt-5-mini"
    conversation_id: Optional[UUID] = Field(
        default=None,
        description="If provided, retrieves RAG context from conversation's vector_index.",
    )
    department_ids: List[UUID] = Field(
        default_factory=list,
        description="Knowledge Vault department IDs to retrieve context from.",
    )
    document_ids: List[UUID] = Field(
        default_factory=list,
        description="Specific document IDs to scope hybrid retrieval.",
    )
    strict_grounding: bool = Field(
        default=False,
        description="When True, restrict answers strictly to retrieved sources.",
    )
    parser_strategy: Literal["quality", "speed"] = Field(
        default="speed",
        description="Preferred parser strategy metadata.",
    )
    k: int = Field(
        default=10, ge=0, description="Number of documents to retrieve for RAG."
    )
    kwargs: Dict[str, Any] = Field(
        default_factory=dict,
        description="Additional kwargs passed to the LLM (temperature, max_tokens, reasoning_effort, etc.).",
    )


class ChatResponse(BaseModel):
    content: str
    model_name: str
    usage: Optional[Dict[str, Any]] = None
    reasoning_content: Optional[str] = None
    sources: Optional[List[SourceCitation]] = None


# ========== Chat History Schemas ==========


class ConversationBase(BaseModel):
    title: str
    user_id: str
    org_id: str


class ConversationCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=255)
    is_draft: bool = True


class ConversationUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=255)
    is_draft: Optional[bool] = None
    model_name: Optional[str] = None


class Conversation(ConversationBase):
    id: UUID
    vector_index: Optional[str] = None
    is_draft: bool = True
    model_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ConversationMessageBase(BaseModel):
    role: Literal["system", "user", "assistant"]
    content: str
    model_name: Optional[str] = None
    reasoning_content: Optional[str] = None
    usage: Optional[Dict[str, Any]] = None
    attached_files: Optional[List[AttachedFile]] = None
    sources: Optional[List[SourceCitation]] = None


class ConversationMessageCreate(ConversationMessageBase):
    conversation_id: UUID


class ConversationMessage(ConversationMessageBase):
    id: UUID
    conversation_id: UUID
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ConversationWithMessages(Conversation):
    messages: List[ConversationMessage] = []


class DeleteAttachedFileRequest(BaseModel):
    message_id: UUID
    file_id: str


class ConversationMessageEditRequest(BaseModel):
    content: str = Field(..., min_length=1)


class HistoryMessageSearchHit(BaseModel):
    message_id: UUID
    conversation_id: UUID
    conversation_title: str
    role: str
    snippet: str
    created_at: datetime


class HistoryDocumentSearchHit(BaseModel):
    document_id: UUID
    file_name: str
    scope_type: str
    department_id: Optional[UUID] = None
    department_name: Optional[str] = None
    conversation_id: Optional[UUID] = None
    page_number: Optional[int] = None
    snippet: str
    updated_at: datetime


class HistorySearchResponse(BaseModel):
    query: str
    conversations: List[Conversation]
    messages: List[HistoryMessageSearchHit]
    documents: List[HistoryDocumentSearchHit]
