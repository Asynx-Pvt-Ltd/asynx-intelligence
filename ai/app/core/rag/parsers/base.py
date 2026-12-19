"""Base classes, exceptions, and segment models for document parsers."""

import os
from abc import ABC, abstractmethod
from dataclasses import dataclass
from typing import Any, Dict, List, Literal, Optional, Tuple


class DocumentParserError(Exception):
    """Base exception for document parsing operations."""


class ParserInitError(DocumentParserError):
    """Raised when the parser fails to initialize."""


class DocumentConversionError(DocumentParserError):
    """Raised when document conversion fails."""


class InvalidDocumentError(DocumentParserError):
    """Raised when the input document is invalid or inaccessible."""


class PageLimitExceededError(DocumentParserError):
    """Raised when a document exceeds the configured page or slide limit."""


@dataclass(frozen=True)
class ParsedSegment:
    """Structured text segment with optional page/slide number and section heading."""

    text: str
    page_number: Optional[int] = None
    section_heading: Optional[str] = None


OutputFormat = Literal["md", "html", "json", "txt"]
ParseResult = Tuple[str, OutputFormat, Dict[str, Any]]


def segments_to_corpus(segments: List[ParsedSegment]) -> str:
    """Serialize structured segments into a clean Markdown corpus."""
    parts: List[str] = []
    for seg in segments:
        cleaned = seg.text.replace("\x00", "").strip()
        if not cleaned:
            continue
        if seg.page_number is not None:
            parts.append(f"--- Page {seg.page_number} ---\n\n{cleaned}")
        elif seg.section_heading:
            parts.append(f"## {seg.section_heading}\n\n{cleaned}")
        else:
            parts.append(cleaned)
    return "\n\n".join(parts)


class BaseDocumentParser(ABC):
    """Abstract base class for PDF parsers."""

    def _validate_path(self, pdf_path: str) -> None:
        if not pdf_path or not pdf_path.strip():
            raise InvalidDocumentError("PDF path cannot be empty.")
        if not os.path.isfile(pdf_path):
            raise InvalidDocumentError(f"File not found: {pdf_path}")
        if not pdf_path.lower().endswith(".pdf"):
            raise InvalidDocumentError(
                f"Expected a .pdf file, got: {os.path.basename(pdf_path)}"
            )

    @abstractmethod
    def parse(self, pdf_path: str) -> ParseResult:
        """Parse a PDF file and return (text, format, metadata)."""
        ...

    def parse_segments(
        self, pdf_path: str
    ) -> Tuple[List[ParsedSegment], Dict[str, Any]]:
        """Parse a PDF file into structured page-aware segments."""
        text, _fmt, meta = self.parse(pdf_path)
        cleaned = text.replace("\x00", "").strip()
        if not cleaned:
            return [], meta
        return [ParsedSegment(text=cleaned)], meta
