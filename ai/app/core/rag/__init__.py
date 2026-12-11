from typing import List, Optional
from langchain_postgres import PGVector
from langchain_openai import OpenAIEmbeddings
from langchain_core.documents import Document
from sqlalchemy import text

from ..config import settings
from ..db import engine


class RAGError(Exception):
    """Base exception for RAG operations."""

    pass


class DBNotInitializedError(RAGError):
    """Raised when database operations are attempted before initialization."""

    pass


class DocumentOperationError(RAGError):
    """Raised when document add/delete operations fail."""

    pass


class SearchError(RAGError):
    """Raised when search or retrieval operations fail."""

    pass


class DBConnectionError(RAGError):
    """Raised when database connection/initialization fails."""

    pass


class RAG:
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
            raise DBConnectionError(
                f"Failed to initialize database with collection '{collection_name}': {e}"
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
        try:
            return db.add_documents(docs, **kwargs)
        except RAGError:
            raise
        except Exception as e:
            raise DocumentOperationError(
                f"Failed to add {len(docs)} documents: {e}"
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
            raise DocumentOperationError(
                f"Failed to delete documents {ids}: {e}"
            ) from e

    def delete_collection(self) -> None:
        """Delete the initialized PGVector collection and all of its documents."""
        db = self._validate_db()
        try:
            db.delete_collection()
        except RAGError:
            raise
        except Exception as e:
            raise DocumentOperationError(
                f"Failed to delete collection: {e}"
            ) from e

    def similarity_search(self, query: str, k: int = 10, **kwargs) -> List[Document]:
        db = self._validate_db()
        if not query.strip():
            raise SearchError("Search query cannot be empty.")
        if k < 1:
            raise SearchError(f"k must be >= 1, got {k}")
        try:
            return db.similarity_search(query, k, **kwargs)
        except RAGError:
            raise
        except Exception as e:
            raise SearchError(
                f"Similarity search failed for query '{query}': {e}"
            ) from e

    def retriever(
        self, query: str, search_type: str = "mmr", **kwargs
    ) -> List[Document]:
        db = self._validate_db()
        if not query.strip():
            raise SearchError("Retriever query cannot be empty.")

        valid_search_types = {"mmr", "similarity", "similarity_score_threshold"}
        if search_type not in valid_search_types:
            raise SearchError(
                f"Invalid search_type '{search_type}'. Must be one of {valid_search_types}"
            )
        try:
            retriever = db.as_retriever(search_type=search_type, **kwargs)
            return retriever.invoke(query)
        except RAGError:
            raise
        except Exception as e:
            raise SearchError(
                f"Retrieval failed for query '{query}' with search_type '{search_type}': {e}"
            ) from e
