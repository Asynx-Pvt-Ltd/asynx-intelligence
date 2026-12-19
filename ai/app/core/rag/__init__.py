"""PGVector RAG store wrapper."""

import logging
import threading
from typing import List, Optional, Tuple
from langchain_postgres import PGVector
from langchain_openai import OpenAIEmbeddings
from langchain_core.documents import Document
from sqlalchemy import text

from ..db import engine
from .chunker import sanitize_metadata, sanitize_pg_text

logger = logging.getLogger(__name__)

# Serialize PGVector table/model initialization because langchain_postgres
# populates module-global `_classes` on shared SQLAlchemy MetaData lazily.
_PGVECTOR_INIT_LOCK = threading.Lock()


class RAGError(Exception):
    """Base exception for RAG operations."""


class DBNotInitializedError(RAGError):
    """Raised when database operations are attempted before initialization."""


class DocumentOperationError(RAGError):
    """Raised when document add/delete operations fail."""


class SearchError(RAGError):
    """Raised when search or retrieval operations fail."""


class DBConnectionError(RAGError):
    """Raised when database connection/initialization fails."""


def _summarize_pg_error(exc: Exception) -> str:
    """Strip bulky SQL/vector parameter dumps from SQLAlchemy/psycopg error messages."""
    raw = str(exc)
    first_line = raw.split("[SQL:", 1)[0].split("(Background on this error", 1)[0].strip()
    return first_line or type(exc).__name__


class RAG:
    """PGVector-backed vector store service scoped to a collection."""

    def __init__(self, embedding: OpenAIEmbeddings):
        self.embedding = embedding
        self.db: Optional[PGVector] = None

    @staticmethod
    def _is_vector_extension_installed() -> bool:
        try:
            with engine.connect() as conn:
                result = conn.execute(
                    text("SELECT EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'vector')")
                ).scalar()
                return bool(result)
        except Exception:
            return False

    def init_db(self, collection_name: str = "default_collection") -> None:
        try:
            with _PGVECTOR_INIT_LOCK:
                vector_installed = self._is_vector_extension_installed()

                self.db = PGVector(
                    embeddings=self.embedding,
                    collection_name=collection_name,
                    connection=engine,
                    use_jsonb=True,
                    create_extension=not vector_installed,
                )
        except Exception as e:
            err_msg = str(e)
            if "permission denied to create extension" in err_msg.lower():
                raise DBConnectionError(
                    f"Failed to initialize vector database for collection '{collection_name}': "
                    "PostgreSQL extension 'vector' is not enabled in this database and the configured DB user "
                    "lacks superuser privileges. Run `CREATE EXTENSION IF NOT EXISTS vector;` once as a PostgreSQL superuser."
                ) from e
            logger.exception("PGVector init_db failed for collection %s", collection_name)
            raise DBConnectionError(
                f"Failed to initialize vector collection '{collection_name}': {_summarize_pg_error(e)}"
            ) from e

    def _validate_db(self) -> PGVector:
        if not self.db:
            raise DBNotInitializedError(
                "Database not initialized. Call init_db() first."
            )
        return self.db

    def add_documents(self, docs: List[Document], **kwargs) -> List[str]:
        db = self._validate_db()
        if not docs:
            raise DocumentOperationError("Cannot add an empty document list.")
        sanitized_docs = [
            Document(
                page_content=sanitize_pg_text(doc.page_content),
                metadata=sanitize_metadata(doc.metadata),
            )
            for doc in docs
        ]
        try:
            return db.add_documents(sanitized_docs, **kwargs)
        except RAGError:
            raise
        except Exception as e:
            logger.exception("PGVector add_documents failed")
            raise DocumentOperationError(
                f"Failed to store {len(sanitized_docs)} document chunks: {_summarize_pg_error(e)}"
            ) from e

    def delete(self, ids: List[str]) -> bool:
        db = self._validate_db()
        if not ids:
            raise DocumentOperationError("Cannot delete with an empty ID list.")
        try:
            return db.delete(ids)
        except RAGError:
            raise
        except Exception as e:
            logger.exception("PGVector delete failed")
            raise DocumentOperationError(
                f"Failed to delete documents: {_summarize_pg_error(e)}"
            ) from e

    def delete_collection(self) -> None:
        """Delete the initialized PGVector collection and all of its documents."""
        db = self._validate_db()
        try:
            db.delete_collection()
        except RAGError:
            raise
        except Exception as e:
            logger.exception("PGVector delete_collection failed")
            raise DocumentOperationError(
                f"Failed to delete collection: {_summarize_pg_error(e)}"
            ) from e

    def similarity_search(self, query: str, k: int = 10, **kwargs) -> List[Document]:
        db = self._validate_db()
        clean_query = sanitize_pg_text(query)
        if not clean_query.strip():
            raise SearchError("Search query cannot be empty.")
        if k < 1:
            raise SearchError(f"k must be >= 1, got {k}")
        try:
            return db.similarity_search(clean_query, k, **kwargs)
        except RAGError:
            raise
        except Exception as e:
            logger.exception("PGVector similarity_search failed")
            raise SearchError(
                f"Similarity search failed: {_summarize_pg_error(e)}"
            ) from e

    def similarity_search_with_score(
        self, query: str, k: int = 10, **kwargs
    ) -> List[Tuple[Document, float]]:
        """Execute similarity search and return (Document, distance) pairs."""
        db = self._validate_db()
        clean_query = sanitize_pg_text(query)
        if not clean_query.strip():
            raise SearchError("Search query cannot be empty.")
        if k < 1:
            raise SearchError(f"k must be >= 1, got {k}")
        try:
            return db.similarity_search_with_score(clean_query, k, **kwargs)
        except RAGError:
            raise
        except Exception as e:
            logger.exception("PGVector similarity_search_with_score failed")
            raise SearchError(
                f"Similarity search failed: {_summarize_pg_error(e)}"
            ) from e

    def retriever(
        self, query: str, search_type: str = "mmr", **kwargs
    ) -> List[Document]:
        db = self._validate_db()
        clean_query = sanitize_pg_text(query)
        if not clean_query.strip():
            raise SearchError("Retriever query cannot be empty.")

        valid_search_types = {"mmr", "similarity", "similarity_score_threshold"}
        if search_type not in valid_search_types:
            raise SearchError(
                f"Invalid search_type '{search_type}'. Must be one of {valid_search_types}"
            )
        try:
            retriever = db.as_retriever(search_type=search_type, **kwargs)
            return retriever.invoke(clean_query)
        except RAGError:
            raise
        except Exception as e:
            logger.exception("PGVector retriever failed")
            raise SearchError(
                f"Retrieval failed: {_summarize_pg_error(e)}"
            ) from e
