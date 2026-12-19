"""Add Knowledge Vault tables, hybrid FTS indexes, and message sources.

Revision ID: b3e4f5a6c7d8
Revises: 8252171cdd84
Create Date: 2026-12-19 04:45:00.000000

"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = "b3e4f5a6c7d8"
down_revision: Union[str, Sequence[str], None] = "8252171cdd84"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Create Knowledge Vault tables, FTS generated tsvector + GIN indexes, and sources column."""
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    is_postgres = bind.dialect.name == "postgresql"
    uuid_type = postgresql.UUID(as_uuid=True) if is_postgres else sa.String(36)

    if not inspector.has_table("org_departments"):
        op.create_table(
            "org_departments",
            sa.Column("id", uuid_type, primary_key=True, nullable=False),
            sa.Column("org_id", sa.String(255), nullable=False),
            sa.Column("name", sa.String(120), nullable=False),
            sa.Column("slug", sa.String(120), nullable=False),
            sa.Column("description", sa.Text(), nullable=True),
            sa.Column("color_token", sa.String(32), nullable=True),
            sa.Column(
                "visibility",
                sa.String(32),
                nullable=False,
                server_default="all_members",
            ),
            sa.Column("created_at", sa.DateTime(), nullable=False),
            sa.UniqueConstraint("org_id", "slug", name="uq_org_departments_org_slug"),
        )
        op.create_index("ix_org_departments_id", "org_departments", ["id"])
        op.create_index("ix_org_departments_org_id", "org_departments", ["org_id"])

    if not inspector.has_table("org_documents"):
        op.create_table(
            "org_documents",
            sa.Column("id", uuid_type, primary_key=True, nullable=False),
            sa.Column("org_id", sa.String(255), nullable=False),
            sa.Column("uploaded_by", sa.String(255), nullable=False),
            sa.Column(
                "department_id",
                uuid_type,
                sa.ForeignKey("org_departments.id", ondelete="SET NULL"),
                nullable=True,
            ),
            sa.Column(
                "scope_type",
                sa.String(32),
                nullable=False,
                server_default="vault",
            ),
            sa.Column(
                "conversation_id",
                uuid_type,
                sa.ForeignKey("chat_conversations.id", ondelete="CASCADE"),
                nullable=True,
            ),
            sa.Column("vector_index", sa.String(255), nullable=False),
            sa.Column("file_name", sa.String(512), nullable=False),
            sa.Column("extension", sa.String(32), nullable=False),
            sa.Column("mime_type", sa.String(255), nullable=True),
            sa.Column("byte_size", sa.BigInteger(), nullable=False, server_default="0"),
            sa.Column("sha256_hash", sa.CHAR(64), nullable=False),
            sa.Column(
                "parser_strategy",
                sa.String(32),
                nullable=False,
                server_default="speed",
            ),
            sa.Column(
                "status",
                sa.String(32),
                nullable=False,
                server_default="indexed",
            ),
            sa.Column("error_message", sa.Text(), nullable=True),
            sa.Column("page_count", sa.Integer(), nullable=True),
            sa.Column("chunk_count", sa.Integer(), nullable=False, server_default="0"),
            sa.Column("embedding_profile", sa.String(255), nullable=False),
            sa.Column(
                "visibility",
                sa.String(32),
                nullable=False,
                server_default="all_members",
            ),
            sa.Column("summary", sa.Text(), nullable=True),
            sa.Column("created_at", sa.DateTime(), nullable=False),
            sa.Column("updated_at", sa.DateTime(), nullable=False),
        )
        op.create_index("ix_org_documents_id", "org_documents", ["id"])
        op.create_index("ix_org_documents_org_id", "org_documents", ["org_id"])
        op.create_index(
            "ix_org_documents_department_id", "org_documents", ["department_id"]
        )
        op.create_index(
            "ix_org_documents_conversation_id", "org_documents", ["conversation_id"]
        )
        op.create_index(
            "ix_org_documents_vector_index", "org_documents", ["vector_index"]
        )
        op.create_index(
            "ix_org_documents_org_scope_updated",
            "org_documents",
            ["org_id", "scope_type", sa.text("updated_at DESC")],
        )
        op.create_index(
            "ix_org_documents_org_dept_updated",
            "org_documents",
            ["org_id", "department_id", sa.text("updated_at DESC")],
        )
        op.create_index(
            "ix_org_documents_org_sha256",
            "org_documents",
            ["org_id", "sha256_hash"],
        )

    if not inspector.has_table("org_document_chunks"):
        op.create_table(
            "org_document_chunks",
            sa.Column("id", uuid_type, primary_key=True, nullable=False),
            sa.Column(
                "document_id",
                uuid_type,
                sa.ForeignKey("org_documents.id", ondelete="CASCADE"),
                nullable=False,
            ),
            sa.Column("org_id", sa.String(255), nullable=False),
            sa.Column(
                "department_id",
                uuid_type,
                sa.ForeignKey("org_departments.id", ondelete="SET NULL"),
                nullable=True,
            ),
            sa.Column(
                "conversation_id",
                uuid_type,
                sa.ForeignKey("chat_conversations.id", ondelete="CASCADE"),
                nullable=True,
            ),
            sa.Column("vector_doc_id", sa.String(255), nullable=True),
            sa.Column("chunk_index", sa.Integer(), nullable=False, server_default="0"),
            sa.Column("page_number", sa.Integer(), nullable=True),
            sa.Column("section_heading", sa.String(512), nullable=True),
            sa.Column("content", sa.Text(), nullable=False),
            sa.Column("created_at", sa.DateTime(), nullable=False),
        )
        op.create_index(
            "ix_org_document_chunks_id", "org_document_chunks", ["id"]
        )
        op.create_index(
            "ix_org_document_chunks_document_id",
            "org_document_chunks",
            ["document_id"],
        )
        op.create_index(
            "ix_org_document_chunks_org_id", "org_document_chunks", ["org_id"]
        )
        op.create_index(
            "ix_org_document_chunks_department_id",
            "org_document_chunks",
            ["department_id"],
        )
        op.create_index(
            "ix_org_document_chunks_conversation_id",
            "org_document_chunks",
            ["conversation_id"],
        )
        op.create_index(
            "ix_org_document_chunks_vector_doc_id",
            "org_document_chunks",
            ["vector_doc_id"],
        )
        op.create_index(
            "ix_org_document_chunks_org_doc",
            "org_document_chunks",
            ["org_id", "document_id"],
        )

    if inspector.has_table("chat_conversation_messages"):
        msg_cols = {
            col["name"] for col in inspector.get_columns("chat_conversation_messages")
        }
        if "sources" not in msg_cols:
            op.add_column(
                "chat_conversation_messages",
                sa.Column("sources", sa.JSON(), nullable=True),
            )

    if is_postgres:
        op.execute(
            sa.text(
                "ALTER TABLE org_document_chunks "
                "ADD COLUMN IF NOT EXISTS tsv tsvector "
                "GENERATED ALWAYS AS ("
                "to_tsvector('english', coalesce(section_heading, '') || ' ' || content)"
                ") STORED"
            )
        )
        op.execute(
            sa.text(
                "CREATE INDEX IF NOT EXISTS ix_org_document_chunks_tsv_gin "
                "ON org_document_chunks USING GIN (tsv)"
            )
        )
        if inspector.has_table("chat_conversations"):
            op.execute(
                sa.text(
                    "CREATE INDEX IF NOT EXISTS ix_chat_conversations_org_user_updated "
                    "ON chat_conversations (org_id, user_id, updated_at DESC)"
                )
            )
        if inspector.has_table("chat_conversation_messages"):
            op.execute(
                sa.text(
                    "CREATE INDEX IF NOT EXISTS ix_chat_conversation_messages_content_fts "
                    "ON chat_conversation_messages USING GIN (to_tsvector('english', content))"
                )
            )


def downgrade() -> None:
    """Drop Knowledge Vault tables, hybrid FTS indexes, and message sources."""
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    is_postgres = bind.dialect.name == "postgresql"

    if is_postgres:
        op.execute(
            sa.text("DROP INDEX IF EXISTS ix_chat_conversation_messages_content_fts")
        )
        op.execute(
            sa.text("DROP INDEX IF EXISTS ix_chat_conversations_org_user_updated")
        )
        op.execute(sa.text("DROP INDEX IF EXISTS ix_org_document_chunks_tsv_gin"))

    if inspector.has_table("chat_conversation_messages"):
        msg_cols = {
            col["name"] for col in inspector.get_columns("chat_conversation_messages")
        }
        if "sources" in msg_cols:
            op.drop_column("chat_conversation_messages", "sources")

    if inspector.has_table("org_document_chunks"):
        op.drop_table("org_document_chunks")
    if inspector.has_table("org_documents"):
        op.drop_table("org_documents")
    if inspector.has_table("org_departments"):
        op.drop_table("org_departments")
