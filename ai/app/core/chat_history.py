import logging
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional, Sequence
from uuid import UUID

from sqlalchemy import desc, or_, text
from sqlalchemy.orm import Session

from app.models.chat import Conversation, ConversationMessage
from app.models.document import OrgDepartment, OrgDocument, OrgDocumentChunk
from app.schemas.chat import (
    ConversationMessageCreate,
    ConversationUpdate,
    HistoryDocumentSearchHit,
    HistoryMessageSearchHit,
    HistorySearchResponse,
)
from app.schemas.rag import AttachedFile

logger = logging.getLogger(__name__)


class ChatHistoryService:
    """Service for managing tenant-scoped chat history (conversations and messages)."""

    @staticmethod
    def create_conversation(
        db: Session,
        title: str,
        user_id: str,
        org_id: str,
        is_draft: bool = True,
    ) -> Conversation:
        """Create a new conversation bound to the authenticated tenant."""
        if not user_id or not org_id:
            raise ValueError("user_id and org_id are required to create a conversation")

        db_conversation = Conversation(
            title=title,
            user_id=user_id,
            org_id=org_id,
            is_draft=is_draft,
        )
        db.add(db_conversation)
        db.commit()
        db.refresh(db_conversation)
        logger.debug(f"Created conversation {db_conversation.id}")
        return db_conversation

    @staticmethod
    def get_conversation(
        db: Session,
        conversation_id: UUID,
        org_id: str,
    ) -> Optional[Conversation]:
        """Retrieve a conversation by ID scoped to ``org_id``."""
        return (
            db.query(Conversation)
            .filter(
                Conversation.id == conversation_id,
                Conversation.org_id == org_id,
            )
            .first()
        )

    @staticmethod
    def list_conversations(
        db: Session,
        org_id: str,
        user_id: Optional[str] = None,
        skip: int = 0,
        limit: int = 100,
    ) -> List[Conversation]:
        """List conversations for ``org_id`` (optionally filtered by ``user_id``)."""
        query = db.query(Conversation).filter(Conversation.org_id == org_id)
        if user_id is not None:
            query = query.filter(Conversation.user_id == user_id)
        return (
            query.order_by(desc(Conversation.updated_at))
            .offset(skip)
            .limit(limit)
            .all()
        )

    @staticmethod
    def update_conversation(
        db: Session,
        conversation_id: UUID,
        conversation_in: ConversationUpdate,
        org_id: str,
    ) -> Optional[Conversation]:
        """Update conversation fields scoped to ``org_id``."""
        db_conversation = ChatHistoryService.get_conversation(
            db, conversation_id, org_id=org_id
        )
        if not db_conversation:
            return None

        update_data = conversation_in.model_dump(exclude_unset=True)
        for forbidden_field in ("vector_index", "document_ids", "org_id", "user_id", "id"):
            update_data.pop(forbidden_field, None)

        for field, value in update_data.items():
            setattr(db_conversation, field, value)
        db_conversation.updated_at = datetime.now(timezone.utc)
        db.add(db_conversation)
        db.commit()
        db.refresh(db_conversation)
        return db_conversation

    @staticmethod
    def delete_conversation(
        db: Session,
        conversation_id: UUID,
        org_id: str,
    ) -> bool:
        """Delete a conversation and all its messages scoped to ``org_id``."""
        db_conversation = ChatHistoryService.get_conversation(
            db, conversation_id, org_id=org_id
        )
        if not db_conversation:
            return False
        db.delete(db_conversation)
        db.commit()
        return True

    @staticmethod
    def add_message(
        db: Session,
        message_in: ConversationMessageCreate,
        org_id: str,
    ) -> ConversationMessage:
        """Add a message to an existing conversation owned by ``org_id``."""
        conversation = ChatHistoryService.get_conversation(
            db, message_in.conversation_id, org_id=org_id
        )
        if not conversation:
            raise ValueError(f"Conversation {message_in.conversation_id} not found")

        attached_files_json: Optional[List[Dict[str, Any]]] = None
        if message_in.attached_files:
            attached_files_json = []
            for f in message_in.attached_files:
                file_dict = f.model_dump()
                if file_dict.get("file_id"):
                    file_dict["file_id"] = str(file_dict["file_id"])
                attached_files_json.append(file_dict)

        sources_json: Optional[List[Dict[str, Any]]] = None
        if message_in.sources:
            sources_json = [
                s.model_dump() if hasattr(s, "model_dump") else dict(s)
                for s in message_in.sources
            ]

        db_message = ConversationMessage(
            conversation_id=message_in.conversation_id,
            role=message_in.role,
            content=message_in.content,
            attached_files=attached_files_json,
            model_name=message_in.model_name,
            reasoning_content=message_in.reasoning_content,
            usage=message_in.usage,
            sources=sources_json,
        )
        conversation.updated_at = datetime.now(timezone.utc)
        db.add(db_message)
        db.commit()
        db.refresh(db_message)
        logger.debug(
            f"Added message {db_message.id} to conversation {message_in.conversation_id}"
        )
        return db_message

    @staticmethod
    def get_messages(
        db: Session,
        conversation_id: UUID,
        org_id: str,
        skip: int = 0,
        limit: int = 500,
    ) -> List[ConversationMessage]:
        """Retrieve chronological messages for a conversation scoped to ``org_id``."""
        return (
            db.query(ConversationMessage)
            .join(Conversation, ConversationMessage.conversation_id == Conversation.id)
            .filter(
                ConversationMessage.conversation_id == conversation_id,
                Conversation.org_id == org_id,
            )
            .order_by(ConversationMessage.created_at.asc(), ConversationMessage.id.asc())
            .offset(skip)
            .limit(limit)
            .all()
        )

    @staticmethod
    def update_message_attached_files(
        db: Session,
        message_id: UUID,
        attached_files: Sequence[AttachedFile | Dict[str, Any]],
        org_id: str,
    ) -> Optional[ConversationMessage]:
        """Update attached files on a message owned by ``org_id``."""
        db_msg = (
            db.query(ConversationMessage)
            .join(Conversation, ConversationMessage.conversation_id == Conversation.id)
            .filter(
                ConversationMessage.id == message_id,
                Conversation.org_id == org_id,
            )
            .first()
        )
        if not db_msg:
            return None

        serialized_files: List[Dict[str, Any]] = []
        for item in attached_files:
            if isinstance(item, AttachedFile):
                file_dict = item.model_dump()
                if file_dict.get("file_id"):
                    file_dict["file_id"] = str(file_dict["file_id"])
                serialized_files.append(file_dict)
            else:
                serialized_files.append(dict(item))

        db_msg.attached_files = serialized_files
        db.add(db_msg)
        db.commit()
        db.refresh(db_msg)
        return db_msg

    @staticmethod
    def edit_message_and_truncate(
        db: Session,
        conversation_id: UUID,
        message_id: UUID,
        content: str,
        org_id: str,
    ) -> Optional[ConversationMessage]:
        """Update a user message's content and remove all subsequent turns."""
        conversation = ChatHistoryService.get_conversation(
            db, conversation_id, org_id=org_id
        )
        if not conversation:
            return None

        ordered = (
            db.query(ConversationMessage)
            .filter(ConversationMessage.conversation_id == conversation_id)
            .order_by(ConversationMessage.created_at.asc(), ConversationMessage.id.asc())
            .all()
        )
        target_idx = next((i for i, m in enumerate(ordered) if m.id == message_id), None)
        if target_idx is None:
            return None

        target_msg = ordered[target_idx]
        if target_msg.role != "user":
            return None

        target_msg.content = content
        for trailing in ordered[target_idx + 1 :]:
            db.delete(trailing)

        conversation.updated_at = datetime.now(timezone.utc)
        db.commit()
        db.refresh(target_msg)
        return target_msg

    @staticmethod
    def delete_messages_from(
        db: Session,
        conversation_id: UUID,
        message_id: UUID,
        org_id: str,
        inclusive: bool = True,
    ) -> int:
        """Delete messages starting at (or strictly after) ``message_id``."""
        conversation = ChatHistoryService.get_conversation(
            db, conversation_id, org_id=org_id
        )
        if not conversation:
            return -1

        ordered = (
            db.query(ConversationMessage)
            .filter(ConversationMessage.conversation_id == conversation_id)
            .order_by(ConversationMessage.created_at.asc(), ConversationMessage.id.asc())
            .all()
        )
        target_idx = next((i for i, m in enumerate(ordered) if m.id == message_id), None)
        if target_idx is None:
            return -1

        start_idx = target_idx if inclusive else target_idx + 1
        to_delete = ordered[start_idx:]
        for msg in to_delete:
            db.delete(msg)

        conversation.updated_at = datetime.now(timezone.utc)
        db.commit()
        return len(to_delete)

    @staticmethod
    def get_conversation_with_messages(
        db: Session,
        conversation_id: UUID,
        org_id: str,
    ) -> Optional[Conversation]:
        """Retrieve a conversation and its chronological messages scoped to ``org_id``."""
        conversation = ChatHistoryService.get_conversation(
            db, conversation_id, org_id=org_id
        )
        if not conversation:
            return None

        conversation.messages = (
            db.query(ConversationMessage)
            .filter(ConversationMessage.conversation_id == conversation_id)
            .order_by(ConversationMessage.created_at.asc(), ConversationMessage.id.asc())
            .all()
        )
        return conversation

    @staticmethod
    def update_conversation_rag(
        db: Session,
        conversation_id: UUID,
        vector_index: str,
        org_id: str,
    ) -> Optional[Conversation]:
        """Update RAG ``vector_index`` on a conversation scoped to ``org_id``."""
        db_conversation = ChatHistoryService.get_conversation(
            db, conversation_id, org_id=org_id
        )
        if not db_conversation:
            return None

        db_conversation.vector_index = vector_index
        db.add(db_conversation)
        db.commit()
        db.refresh(db_conversation)
        return db_conversation

    @staticmethod
    def _build_snippet(content: str, query: str, max_len: int = 200) -> str:
        """Build a compact snippet centered around the first query term match."""
        collapsed = " ".join((content or "").split())
        if len(collapsed) <= max_len:
            return collapsed
        terms = [t.lower() for t in query.split() if len(t) >= 2]
        lowered = collapsed.lower()
        hit_idx = -1
        for term in terms:
            pos = lowered.find(term)
            if pos >= 0:
                hit_idx = pos
                break
        if hit_idx < 0:
            return collapsed[:max_len] + "..."
        start = max(0, hit_idx - max_len // 3)
        end = min(len(collapsed), start + max_len)
        prefix = "..." if start > 0 else ""
        suffix = "..." if end < len(collapsed) else ""
        return f"{prefix}{collapsed[start:end]}{suffix}"

    @staticmethod
    def search_workspace(
        db: Session,
        *,
        org_id: str,
        user_id: str,
        is_admin: bool,
        query: str,
        limit: int = 20,
    ) -> HistorySearchResponse:
        """Full-text search across user conversations, messages, and authorized documents."""
        clean_q = query.replace("\x00", "").strip()
        if not clean_q:
            return HistorySearchResponse(
                query="", conversations=[], messages=[], documents=[]
            )

        pattern = f"%{clean_q}%"
        is_postgres = db.bind is not None and db.bind.dialect.name == "postgresql"

        # 1) Conversations owned by (org_id, user_id)
        conversations = (
            db.query(Conversation)
            .filter(
                Conversation.org_id == org_id,
                Conversation.user_id == user_id,
                Conversation.title.ilike(pattern),
            )
            .order_by(desc(Conversation.updated_at))
            .limit(limit)
            .all()
        )

        # 2) Messages within conversations owned by (org_id, user_id)
        msg_base = (
            db.query(ConversationMessage, Conversation.title)
            .join(Conversation, ConversationMessage.conversation_id == Conversation.id)
            .filter(
                Conversation.org_id == org_id,
                Conversation.user_id == user_id,
            )
        )
        if is_postgres:
            msg_rows = (
                msg_base.filter(
                    text(
                        "to_tsvector('english', chat_conversation_messages.content) "
                        "@@ websearch_to_tsquery('english', :fts_q)"
                    )
                )
                .params(fts_q=clean_q)
                .order_by(
                    text(
                        "ts_rank_cd(to_tsvector('english', chat_conversation_messages.content), "
                        "websearch_to_tsquery('english', :fts_q)) DESC"
                    ),
                    ConversationMessage.created_at.desc(),
                )
                .limit(limit)
                .all()
            )
        else:
            msg_rows = (
                msg_base.filter(ConversationMessage.content.ilike(pattern))
                .order_by(ConversationMessage.created_at.desc())
                .limit(limit)
                .all()
            )

        message_hits = [
            HistoryMessageSearchHit(
                message_id=msg.id,
                conversation_id=msg.conversation_id,
                conversation_title=conv_title,
                role=msg.role,
                snippet=ChatHistoryService._build_snippet(msg.content, clean_q),
                created_at=msg.created_at,
            )
            for msg, conv_title in msg_rows
        ]

        # 3) Authorized Vault & user-owned thread documents
        chunk_base = (
            db.query(OrgDocumentChunk, OrgDocument, OrgDepartment.name)
            .join(OrgDocument, OrgDocumentChunk.document_id == OrgDocument.id)
            .outerjoin(OrgDepartment, OrgDocument.department_id == OrgDepartment.id)
            .outerjoin(Conversation, OrgDocument.conversation_id == Conversation.id)
            .filter(
                OrgDocument.org_id == org_id,
                OrgDocumentChunk.org_id == org_id,
                OrgDocument.status == "indexed",
                or_(
                    OrgDocument.scope_type == "vault",
                    Conversation.user_id == user_id,
                ),
            )
        )
        if not is_admin:
            chunk_base = chunk_base.filter(
                OrgDocument.visibility == "all_members",
                or_(
                    OrgDepartment.id.is_(None),
                    OrgDepartment.visibility == "all_members",
                ),
            )

        if is_postgres:
            chunk_rows = (
                chunk_base.filter(
                    or_(
                        OrgDocument.file_name.ilike(pattern),
                        text(
                            "org_document_chunks.tsv @@ websearch_to_tsquery('english', :fts_q)"
                        ),
                    )
                )
                .params(fts_q=clean_q)
                .order_by(
                    text(
                        "ts_rank_cd(org_document_chunks.tsv, websearch_to_tsquery('english', :fts_q)) DESC"
                    ),
                    OrgDocument.updated_at.desc(),
                )
                .limit(limit * 2)
                .all()
            )
        else:
            chunk_rows = (
                chunk_base.filter(
                    or_(
                        OrgDocument.file_name.ilike(pattern),
                        OrgDocumentChunk.content.ilike(pattern),
                    )
                )
                .order_by(OrgDocument.updated_at.desc())
                .limit(limit * 2)
                .all()
            )

        doc_hits: List[HistoryDocumentSearchHit] = []
        seen_doc_ids = set()
        for chunk_row, doc_row, dept_name in chunk_rows:
            if doc_row.id in seen_doc_ids:
                continue
            seen_doc_ids.add(doc_row.id)
            doc_hits.append(
                HistoryDocumentSearchHit(
                    document_id=doc_row.id,
                    file_name=doc_row.file_name,
                    scope_type=doc_row.scope_type,
                    department_id=doc_row.department_id,
                    department_name=dept_name,
                    conversation_id=doc_row.conversation_id,
                    page_number=chunk_row.page_number,
                    snippet=ChatHistoryService._build_snippet(chunk_row.content, clean_q),
                    updated_at=doc_row.updated_at,
                )
            )
            if len(doc_hits) >= limit:
                break

        return HistorySearchResponse(
            query=clean_q,
            conversations=conversations,
            messages=message_hits,
            documents=doc_hits,
        )
