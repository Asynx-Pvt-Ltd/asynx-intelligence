"""Layout-aware Quality PDF parser using PyMuPDF, pdfplumber, and optional LlamaParse OCR."""

import logging
import os
import statistics
import time
from typing import Any, Dict, List, Optional, Tuple

import httpx
from pypdf import PdfReader

from app.core.config import settings

from .base import (
    BaseDocumentParser,
    DocumentConversionError,
    PageLimitExceededError,
    ParsedSegment,
    ParseResult,
    segments_to_corpus,
)

logger = logging.getLogger(__name__)

try:
    import fitz  # type: ignore[import-untyped]
except ImportError:
    fitz = None  # type: ignore[assignment]

try:
    import pdfplumber  # type: ignore[import-untyped]
except ImportError:
    pdfplumber = None  # type: ignore[assignment]

_LLAMA_PARSE_BASE_URL = "https://api.cloud.llamaindex.ai/api/parsing"
_SCANNED_CHARS_PER_PAGE_THRESHOLD = 40


def has_quality_pdf_engines() -> Dict[str, bool]:
    """Report availability of optional layout-aware PDF extraction libraries."""
    return {
        "pymupdf": fitz is not None,
        "pdfplumber": pdfplumber is not None,
        "llama_parse_ocr": bool(settings.LLAMA_CLOUD_API_KEY),
    }


def _table_to_markdown(rows: List[List[Optional[str]]]) -> str:
    """Serialize extracted table rows into a clean Markdown pipe table."""
    cleaned_rows: List[List[str]] = []
    for row in rows:
        if not row:
            continue
        cells = [
            " ".join(str(cell or "").replace("\x00", "").replace("|", "\\|").split())
            for cell in row
        ]
        if any(cells):
            cleaned_rows.append(cells)

    if not cleaned_rows:
        return ""

    col_count = max(len(r) for r in cleaned_rows)
    if col_count == 0:
        return ""

    padded = [r + [""] * (col_count - len(r)) for r in cleaned_rows]
    # Drop trailing columns that are completely empty across all rows
    non_empty_cols = [
        idx
        for idx in range(col_count)
        if any(row[idx] for row in padded)
    ]
    if not non_empty_cols:
        return ""

    normalized = [[row[idx] for idx in non_empty_cols] for row in padded]
    header = "| " + " | ".join(normalized[0]) + " |"
    separator = "| " + " | ".join("---" for _ in normalized[0]) + " |"
    body = ["| " + " | ".join(row) + " |" for row in normalized[1:]]
    return "\n".join([header, separator, *body])


def _bboxes_overlap(
    a: Tuple[float, float, float, float],
    b: Tuple[float, float, float, float],
) -> bool:
    """Return True if two (x0, y0, x1, y1) bounding boxes meaningfully overlap."""
    ax0, ay0, ax1, ay1 = a
    bx0, by0, bx1, by1 = b
    ix0 = max(ax0, bx0)
    iy0 = max(ay0, by0)
    ix1 = min(ax1, bx1)
    iy1 = min(ay1, by1)
    if ix1 <= ix0 or iy1 <= iy0:
        return False
    inter_area = (ix1 - ix0) * (iy1 - iy0)
    a_area = max(1.0, (ax1 - ax0) * (ay1 - ay0))
    return (inter_area / a_area) > 0.35


def _parse_with_llamaparse_api(pdf_path: str, api_key: str) -> List[ParsedSegment]:
    """Send a scanned PDF to the LlamaParse REST API and split returned Markdown into segments."""
    headers = {"Authorization": f"Bearer {api_key}"}
    file_name = os.path.basename(pdf_path)

    try:
        with httpx.Client(timeout=60.0) as client:
            with open(pdf_path, "rb") as fh:
                upload_resp = client.post(
                    f"{_LLAMA_PARSE_BASE_URL}/upload",
                    headers=headers,
                    files={"file": (file_name, fh, "application/pdf")},
                    data={"result_type": "markdown"},
                )
            upload_resp.raise_for_status()
            job_id = upload_resp.json().get("id")
            if not job_id:
                raise DocumentConversionError("LlamaParse upload did not return a job id.")

            deadline = time.monotonic() + 60.0
            status_val = "PENDING"
            while time.monotonic() < deadline:
                status_resp = client.get(
                    f"{_LLAMA_PARSE_BASE_URL}/job/{job_id}",
                    headers=headers,
                )
                status_resp.raise_for_status()
                status_val = str(status_resp.json().get("status", "")).upper()
                if status_val == "SUCCESS":
                    break
                if status_val in ("ERROR", "FAILED", "CANCELED"):
                    raise DocumentConversionError(
                        f"LlamaParse OCR job failed with status {status_val}."
                    )
                time.sleep(1.5)

            if status_val != "SUCCESS":
                raise DocumentConversionError("LlamaParse OCR job timed out.")

            result_resp = client.get(
                f"{_LLAMA_PARSE_BASE_URL}/job/{job_id}/result/markdown",
                headers=headers,
            )
            result_resp.raise_for_status()
            payload = result_resp.json()
            markdown_text = str(payload.get("markdown") or "").replace("\x00", "").strip()
    except DocumentConversionError:
        raise
    except Exception as exc:
        safe_msg = str(exc).replace(api_key, "***") if api_key else str(exc)
        raise DocumentConversionError(f"LlamaParse OCR fallback failed: {safe_msg}") from exc

    if not markdown_text:
        return []

    raw_pages = [p.strip() for p in markdown_text.split("\n---\n") if p.strip()]
    if len(raw_pages) > 1:
        return [
            ParsedSegment(text=page_text, page_number=idx)
            for idx, page_text in enumerate(raw_pages, start=1)
        ]
    return [ParsedSegment(text=markdown_text, page_number=1)]


class MarkerParser(BaseDocumentParser):
    """Layout-aware PDF parser using PyMuPDF + pdfplumber, with pypdf/LlamaParse fallback."""

    def __init__(self, config: Optional[Dict[str, Any]] = None):
        self.config = config or {}

    def _extract_pymupdf_segments(
        self, pdf_path: str, max_pages: Optional[int]
    ) -> Tuple[List[ParsedSegment], int, str]:
        """Extract heading-aware text and Markdown tables using PyMuPDF and pdfplumber."""
        doc = fitz.open(pdf_path)
        plumber_ctx = pdfplumber.open(pdf_path) if pdfplumber is not None else None
        try:
            page_count = len(doc)
            if isinstance(max_pages, int) and max_pages > 0 and page_count > max_pages:
                raise PageLimitExceededError(
                    f"Document has {page_count} pages, exceeding the limit of {max_pages} pages."
                )

            # Sample font sizes across the first 10 pages to establish body text size
            font_sizes: List[float] = []
            for sample_idx in range(min(page_count, 10)):
                page_dict = doc[sample_idx].get_text("dict")
                for block in page_dict.get("blocks", []):
                    for line in block.get("lines", []):
                        for span in line.get("spans", []):
                            text = str(span.get("text") or "").strip()
                            size = span.get("size")
                            if text and isinstance(size, (int, float)) and size > 0:
                                font_sizes.append(float(size))

            body_font_size = statistics.median(font_sizes) if font_sizes else 11.0
            heading_threshold = body_font_size * 1.18

            segments: List[ParsedSegment] = []
            current_heading: Optional[str] = None

            for page_idx in range(page_count):
                page_num = page_idx + 1
                fitz_page = doc[page_idx]
                page_heading: Optional[str] = None
                table_bboxes: List[Tuple[float, float, float, float]] = []
                table_items: List[Tuple[float, str]] = []

                if plumber_ctx is not None and page_idx < len(plumber_ctx.pages):
                    try:
                        plumber_page = plumber_ctx.pages[page_idx]
                        found_tables = plumber_page.find_tables()
                        for tbl in found_tables:
                            rows = tbl.extract()
                            md_table = _table_to_markdown(rows)
                            if md_table:
                                bbox = tuple(float(v) for v in tbl.bbox)
                                table_bboxes.append(bbox)  # type: ignore[arg-type]
                                table_items.append((bbox[1], md_table))
                    except Exception as exc:
                        logger.debug(
                            "pdfplumber table extraction skipped on page %d: %s",
                            page_num,
                            exc,
                        )

                ordered_items: List[Tuple[float, str]] = list(table_items)
                page_dict = fitz_page.get_text("dict")
                for block in page_dict.get("blocks", []):
                    if block.get("type", 0) != 0:
                        continue
                    bbox_raw = block.get("bbox", (0.0, 0.0, 0.0, 0.0))
                    block_bbox = (
                        float(bbox_raw[0]),
                        float(bbox_raw[1]),
                        float(bbox_raw[2]),
                        float(bbox_raw[3]),
                    )
                    if any(_bboxes_overlap(block_bbox, tb) for tb in table_bboxes):
                        continue

                    block_lines: List[str] = []
                    for line in block.get("lines", []):
                        spans = line.get("spans", [])
                        line_text = "".join(
                            str(s.get("text") or "") for s in spans
                        ).replace("\x00", "").strip()
                        if not line_text:
                            continue

                        max_span_size = max(
                            (
                                float(s.get("size", body_font_size))
                                for s in spans
                                if str(s.get("text") or "").strip()
                            ),
                            default=body_font_size,
                        )
                        is_bold = any(
                            bool(int(s.get("flags", 0)) & 16)
                            for s in spans
                            if str(s.get("text") or "").strip()
                        )
                        looks_like_heading = (
                            len(line_text) <= 120
                            and not line_text.endswith(".")
                            and (
                                max_span_size >= heading_threshold
                                or (is_bold and max_span_size >= body_font_size * 1.05 and len(line_text) <= 80)
                            )
                        )
                        if looks_like_heading and not any(ch.isdigit() and len(line_text) < 4 for ch in line_text):
                            current_heading = line_text
                            if page_heading is None:
                                page_heading = line_text
                            block_lines.append(f"## {line_text}")
                        else:
                            block_lines.append(line_text)

                    block_text = "\n".join(block_lines).strip()
                    if block_text:
                        ordered_items.append((block_bbox[1], block_text))

                ordered_items.sort(key=lambda item: item[0])
                page_text = "\n\n".join(item[1] for item in ordered_items).strip()

                if not page_text:
                    fallback_text = (fitz_page.get_text("text") or "").replace("\x00", "").strip()
                    page_text = fallback_text

                if page_text:
                    segments.append(
                        ParsedSegment(
                            text=page_text,
                            page_number=page_num,
                            section_heading=page_heading or current_heading,
                        )
                    )

            engine = "pymupdf+pdfplumber" if plumber_ctx is not None else "pymupdf"
            return segments, page_count, engine
        finally:
            doc.close()
            if plumber_ctx is not None:
                plumber_ctx.close()

    def _extract_pypdf_fallback(
        self, pdf_path: str, max_pages: Optional[int]
    ) -> Tuple[List[ParsedSegment], int, str]:
        """Fallback extraction using pypdf when PyMuPDF is unavailable."""
        reader = PdfReader(pdf_path)
        page_count = len(reader.pages)
        if isinstance(max_pages, int) and max_pages > 0 and page_count > max_pages:
            raise PageLimitExceededError(
                f"Document has {page_count} pages, exceeding the limit of {max_pages} pages."
            )

        segments: List[ParsedSegment] = []
        for page_num, page in enumerate(reader.pages, start=1):
            text = (page.extract_text() or "").replace("\x00", "").strip()
            if text:
                segments.append(ParsedSegment(text=text, page_number=page_num))
        return segments, page_count, "pypdf-fallback"

    def parse_segments(
        self, pdf_path: str
    ) -> Tuple[List[ParsedSegment], Dict[str, Any]]:
        """Extract layout-aware segments from a PDF, falling back to LlamaParse OCR if scanned."""
        self._validate_path(pdf_path)
        max_pages = self.config.get("max_pages")

        try:
            if fitz is not None:
                segments, page_count, engine = self._extract_pymupdf_segments(
                    pdf_path, max_pages=max_pages
                )
            else:
                logger.warning(
                    "PyMuPDF (fitz) is not installed; falling back to pypdf for Quality parser."
                )
                segments, page_count, engine = self._extract_pypdf_fallback(
                    pdf_path, max_pages=max_pages
                )
        except PageLimitExceededError:
            raise
        except Exception as e:
            raise DocumentConversionError(
                f"Failed to extract text from '{pdf_path}': {e}"
            ) from e

        total_chars = sum(len(seg.text.strip()) for seg in segments)
        avg_chars_per_page = total_chars / max(1, page_count)

        if avg_chars_per_page < _SCANNED_CHARS_PER_PAGE_THRESHOLD:
            if settings.LLAMA_CLOUD_API_KEY:
                logger.info(
                    "PDF '%s' appears scanned (%.1f chars/page); invoking LlamaParse OCR fallback.",
                    os.path.basename(pdf_path),
                    avg_chars_per_page,
                )
                ocr_segments = _parse_with_llamaparse_api(
                    pdf_path, settings.LLAMA_CLOUD_API_KEY
                )
                if ocr_segments:
                    return ocr_segments, {
                        "page_count": page_count,
                        "engine": "llamaparse-ocr",
                    }
            elif not segments:
                raise DocumentConversionError(
                    f"No extractable text found in '{pdf_path}'. The PDF appears scanned/image-only and LLAMA_CLOUD_API_KEY OCR is not configured."
                )

        if not segments:
            raise DocumentConversionError(
                f"No extractable text found in '{pdf_path}'."
            )

        return segments, {"page_count": page_count, "engine": engine}

    def parse(self, pdf_path: str) -> ParseResult:
        """Parse a PDF into a structured Markdown corpus and metadata."""
        segments, meta = self.parse_segments(pdf_path)
        return segments_to_corpus(segments), "md", meta
