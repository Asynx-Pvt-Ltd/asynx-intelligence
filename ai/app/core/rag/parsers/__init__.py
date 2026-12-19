"""Document parser package exports."""

from .base import (
    BaseDocumentParser,
    DocumentConversionError,
    DocumentParserError,
    InvalidDocumentError,
    OutputFormat,
    PageLimitExceededError,
    ParsedSegment,
    ParseResult,
    segments_to_corpus,
)
from .document_parser import (
    OFFICE_DOCUMENT_EXTENSIONS,
    SUPPORTED_DOCUMENT_EXTENSIONS,
    TEXT_DOCUMENT_EXTENSIONS,
    parse_document_file,
    parse_document_segments,
)
from .factory import ParserStrategy, create_parser
from .llama_parser import LlamaParser
from .marker_parser import MarkerParser, has_quality_pdf_engines

__all__ = [
    "BaseDocumentParser",
    "DocumentConversionError",
    "DocumentParserError",
    "InvalidDocumentError",
    "OutputFormat",
    "PageLimitExceededError",
    "ParsedSegment",
    "ParseResult",
    "ParserStrategy",
    "LlamaParser",
    "MarkerParser",
    "OFFICE_DOCUMENT_EXTENSIONS",
    "SUPPORTED_DOCUMENT_EXTENSIONS",
    "TEXT_DOCUMENT_EXTENSIONS",
    "create_parser",
    "has_quality_pdf_engines",
    "parse_document_file",
    "parse_document_segments",
    "segments_to_corpus",
]
