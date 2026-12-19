import logging
from typing import List
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.api.deps import TenantContext, get_tenant_context
from app.core.chat_history import ChatHistoryService
from app.core.db import get_db
from app.core.exceptions import UnauthorizedAccessError
from app.core.org_ai_config import resolve_org_credentials
from app.core.rag.dependencies import get_rag
from app.schemas.chat import (
    Conversation,
    ConversationCreate,
    ConversationMessage,
    ConversationMessageCreate,
    ConversationMessageEditRequest,
    ConversationUpdate,
    ConversationWithMessages,
    DeleteAttachedFileRequest,
    HistorySearchResponse,
)
from app.schemas.rag import ConversationRAGUpdate

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/history", tags=["Chat History"])


@router.post("", response_model=Conversation)
def create_conversation(
    conversation_in: ConversationCreate,
    tenant: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    """Create a new conversation bound to the authenticated tenant."""
    try:
        return ChatHistoryService.create_conversation(
            db=db,
            title=conversation_in.title,
            user_id=tenant.user_id,
            org_id=tenant.org_id,
            is_draft=conversation_in.is_draft,
        )
    except Exception as e:
        logger.error(f"Failed to create conversation: {e}")
        raise HTTPException(status_code=500, detail="Internal server error")


@router.get("", response_model=List[Conversation])
def list_conversations(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    tenant: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    """List conversations belonging to the authenticated user and organization."""
    try:
        return ChatHistoryService.list_conversations(
            db,
            org_id=tenant.org_id,
            user_id=tenant.user_id,
            skip=skip,
            limit=limit,
        )
    except Exception as e:
        logger.error(f"Failed to list conversations: {e}")
        raise HTTPException(status_code=500, detail="Internal server error")


@router.get("/search", response_model=HistorySearchResponse)
def search_history(
    q: str = Query(..., min_length=1, max_length=200),
    limit: int = Query(20, ge=1, le=50),
    tenant: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    """Full-text search across conversations, messages, and authorized documents."""
    try:
        return ChatHistoryService.search_workspace(
            db,
            org_id=tenant.org_id,
            user_id=tenant.user_id,
            is_admin=tenant.is_admin,
            query=q,
            limit=limit,
        )
    except Exception as e:
        logger.error(f"Workspace search failed: {e}")
        raise HTTPException(status_code=500, detail="Internal server error")


@router.get("/{conversation_id}", response_model=ConversationWithMessages)
def get_conversation(
    conversation_id: UUID,
    tenant: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    """Retrieve a conversation with its messages scoped to the authenticated org."""
    conversation = ChatHistoryService.get_conversation_with_messages(
        db, conversation_id, org_id=tenant.org_id
    )
    if not conversation:
        raise HTTPException(status_code=404, detail="Conversation not found")
    return conversation


@router.patch("/{conversation_id}", response_model=Conversation)
def update_conversation(
    conversation_id: UUID,
    conversation_in: ConversationUpdate,
    tenant: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    """Update conversation metadata scoped to the authenticated org."""
    conversation = ChatHistoryService.update_conversation(
        db, conversation_id, conversation_in, org_id=tenant.org_id
    )
    if not conversation:
        raise HTTPException(status_code=404, detail="Conversation not found")
    return conversation


@router.patch("/{conversation_id}/rag", response_model=Conversation)
def update_conversation_rag(
    conversation_id: UUID,
    rag_update: ConversationRAGUpdate,
    tenant: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    """Update RAG metadata (vector_index) for a conversation scoped to the org."""
    if not rag_update.vector_index.startswith(f"org_{tenant.org_id}_"):
        raise UnauthorizedAccessError("Vector index").to_http_exception()

    conversation = ChatHistoryService.update_conversation_rag(
        db, conversation_id, rag_update.vector_index, org_id=tenant.org_id
    )
    if not conversation:
        raise HTTPException(status_code=404, detail="Conversation not found")
    return conversation


@router.delete("/{conversation_id}")
def delete_conversation(
    conversation_id: UUID,
    tenant: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    """Delete a conversation and all its messages scoped to the authenticated org."""
    conversation = ChatHistoryService.get_conversation(
        db, conversation_id, org_id=tenant.org_id
    )
    if not conversation:
        raise HTTPException(status_code=404, detail="Conversation not found")

    vector_index = conversation.vector_index
    deleted = ChatHistoryService.delete_conversation(
        db, conversation_id, org_id=tenant.org_id
    )
    if not deleted:
        raise HTTPException(status_code=404, detail="Conversation not found")

    if vector_index and vector_index.startswith(f"org_{tenant.org_id}_"):
        try:
            creds = resolve_org_credentials(db, tenant.org_id)
            rag = get_rag(creds)
            rag.init_db(collection_name=vector_index)
            rag.delete_collection()
        except Exception as exc:
            logger.warning(
                "Best-effort PGVector collection cleanup failed for %s: %s",
                vector_index,
                exc,
            )

    return {"detail": "Conversation deleted"}


@router.post("/{conversation_id}/messages", response_model=ConversationMessage)
def add_message(
    conversation_id: UUID,
    message_in: ConversationMessageCreate,
    tenant: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    """Add a message to a conversation owned by the authenticated org."""
    if message_in.conversation_id != conversation_id:
        raise HTTPException(
            status_code=400,
            detail="Conversation ID in path does not match body",
        )
    try:
        return ChatHistoryService.add_message(
            db, message_in, org_id=tenant.org_id
        )
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        logger.error(f"Failed to add message: {e}")
        raise HTTPException(status_code=500, detail="Internal server error")


@router.get("/{conversation_id}/messages", response_model=List[ConversationMessage])
def get_messages(
    conversation_id: UUID,
    skip: int = Query(0, ge=0),
    limit: int = Query(500, ge=1, le=1000),
    tenant: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    """Retrieve messages for a conversation owned by the authenticated org."""
    conversation = ChatHistoryService.get_conversation(
        db, conversation_id, org_id=tenant.org_id
    )
    if not conversation:
        raise HTTPException(status_code=404, detail="Conversation not found")
    return ChatHistoryService.get_messages(
        db, conversation_id, org_id=tenant.org_id, skip=skip, limit=limit
    )


@router.patch("/{conversation_id}/messages", response_model=List[ConversationMessage])
def delete_attached_files(
    conversation_id: UUID,
    payload: DeleteAttachedFileRequest,
    tenant: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    """Delete a single attached file from a specific message in an org-owned conversation."""
    conversation = ChatHistoryService.get_conversation_with_messages(
        db, conversation_id, org_id=tenant.org_id
    )
    if not conversation:
        raise HTTPException(status_code=404, detail="Conversation not found")

    target_message = next(
        (m for m in conversation.messages if m.id == payload.message_id),
        None,
    )
    if not target_message:
        raise HTTPException(status_code=404, detail="Message not found in conversation")

    if not target_message.attached_files:
        raise HTTPException(status_code=404, detail="No attached files on this message")

    new_attached_files = [
        f for f in target_message.attached_files if f.get("file_id") != payload.file_id
    ]

    if len(new_attached_files) == len(target_message.attached_files):
        raise HTTPException(status_code=404, detail="File not found on this message")

    updated_message = ChatHistoryService.update_message_attached_files(
        db,
        message_id=payload.message_id,
        attached_files=new_attached_files,
        org_id=tenant.org_id,
    )
    if not updated_message:
        raise HTTPException(status_code=500, detail="Failed to update message")

    return ChatHistoryService.get_messages(db, conversation_id, org_id=tenant.org_id)


@router.put("/{conversation_id}/messages/{message_id}", response_model=ConversationMessage)
def edit_message_and_truncate(
    conversation_id: UUID,
    message_id: UUID,
    payload: ConversationMessageEditRequest,
    tenant: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    """Edit a user message's content and remove all trailing turns for regeneration."""
    updated = ChatHistoryService.edit_message_and_truncate(
        db=db,
        conversation_id=conversation_id,
        message_id=message_id,
        content=payload.content.strip(),
        org_id=tenant.org_id,
    )
    if not updated:
        raise HTTPException(status_code=404, detail="Message not found in conversation")
    return updated


@router.delete("/{conversation_id}/messages/{message_id}")
def delete_messages_from(
    conversation_id: UUID,
    message_id: UUID,
    inclusive: bool = Query(True),
    tenant: TenantContext = Depends(get_tenant_context),
    db: Session = Depends(get_db),
):
    """Delete a message (and trailing turns) when retrying an assistant response."""
    deleted_count = ChatHistoryService.delete_messages_from(
        db=db,
        conversation_id=conversation_id,
        message_id=message_id,
        org_id=tenant.org_id,
        inclusive=inclusive,
    )
    if deleted_count < 0:
        raise HTTPException(status_code=404, detail="Message not found in conversation")
    return {"deleted": deleted_count}
