"""Fast digital PDF parser using pypdf with per-page segment tracking."""

import logging
from typing import Any, Dict, List, Optional, Tuple

from pypdf import PdfReader

from .base import (
    BaseDocumentParser,
    DocumentConversionError,
    PageLimitExceededError,
    ParsedSegment,
    ParseResult,
)

logger = logging.getLogger(__name__)


class LlamaParser(BaseDocumentParser):
    """Speed-focused PDF parser extracting digital text per page via pypdf."""

    def __init__(self, config: Optional[Dict[str, Any]] = None):
        self.config = config or {}

    def parse_segments(
        self, pdf_path: str
    ) -> Tuple[List[ParsedSegment], Dict[str, Any]]:
        """Extract per-page ParsedSegment records from a digital PDF."""
        self._validate_path(pdf_path)

        try:
            reader = PdfReader(pdf_path)
        except Exception as e:
            raise DocumentConversionError(
                f"Failed to open PDF file '{pdf_path}': {e}"
            ) from e

        page_count = len(reader.pages)
        max_pages = self.config.get("max_pages")
        if isinstance(max_pages, int) and max_pages > 0 and page_count > max_pages:
            raise PageLimitExceededError(
                f"Document has {page_count} pages, exceeding the limit of {max_pages} pages."
            )

        segments: List[ParsedSegment] = []
        for page_num, page in enumerate(reader.pages, start=1):
            try:
                text = (page.extract_text() or "").replace("\x00", "").strip()
                if text:
                    segments.append(ParsedSegment(text=text, page_number=page_num))
            except Exception as exc:
                logger.debug("Skipping unreadable page %d in %s: %s", page_num, pdf_path, exc)

        if not segments:
            raise DocumentConversionError(
                f"No extractable text found in PDF '{pdf_path}'"
            )

        return segments, {"page_count": page_count, "engine": "pypdf"}

    def parse(self, pdf_path: str) -> ParseResult:
        """Parse a PDF into a Markdown string and extraction metadata."""
        segments, meta = self.parse_segments(pdf_path)
        raw_corpus = "\n\n---\n\n".join(seg.text for seg in segments)
        return raw_corpus, "md", meta
