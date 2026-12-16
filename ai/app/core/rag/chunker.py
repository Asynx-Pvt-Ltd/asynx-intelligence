from typing import Any, Dict, List, Optional
from langchain_core.documents import Document
from langchain_text_splitters import RecursiveCharacterTextSplitter


def sanitize_pg_text(value: str) -> str:
    """Strip NUL (0x00) bytes rejected by PostgreSQL UTF-8 text/JSONB columns."""
    return value.replace("\x00", "")


def sanitize_metadata(metadata: Optional[Dict[str, Any]]) -> Dict[str, Any]:
    """Recursively strip NUL bytes from metadata string keys and values."""
    if not metadata:
        return {}
    cleaned: Dict[str, Any] = {}
    for k, v in metadata.items():
        clean_key = sanitize_pg_text(k) if isinstance(k, str) else k
        if isinstance(v, str):
            cleaned[clean_key] = sanitize_pg_text(v)
        elif isinstance(v, list):
            cleaned[clean_key] = [
                sanitize_pg_text(item) if isinstance(item, str) else item
                for item in v
            ]
        elif isinstance(v, dict):
            cleaned[clean_key] = sanitize_metadata(v)
        else:
            cleaned[clean_key] = v
    return cleaned


def chunk_document(
    text: str,
    metadata: Optional[Dict[str, Any]] = None,
    chunk_size: int = 1000,
    chunk_overlap: int = 200,
) -> List[Document]:
    """Split extracted text into PostgreSQL-safe Document chunks."""
    clean_text = sanitize_pg_text(text)
    splitter = RecursiveCharacterTextSplitter(
        chunk_size=chunk_size,
        chunk_overlap=chunk_overlap,
        length_function=len,
        separators=["\n\n", "\n", ". ", " ", ""],
    )
    base_metadata = sanitize_metadata(metadata)
    chunks = splitter.split_text(clean_text)
    return [
        Document(
            page_content=chunk,
            metadata={**base_metadata, "chunk_index": i},
        )
        for i, chunk in enumerate(chunks)
        if chunk.strip()
    ]
