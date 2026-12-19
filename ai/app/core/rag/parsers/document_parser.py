"""Unified document parser supporting PDF, DOCX, XLSX, PPTX, and structured text files."""

import os
import xml.etree.ElementTree as ET
import zipfile
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

from .base import (
    DocumentConversionError,
    OutputFormat,
    PageLimitExceededError,
    ParsedSegment,
    ParseResult,
    segments_to_corpus,
)
from .factory import ParserStrategy, create_parser

TEXT_DOCUMENT_EXTENSIONS = frozenset(
    {".txt", ".md", ".markdown", ".csv", ".json", ".log", ".yml", ".yaml"}
)

OFFICE_DOCUMENT_EXTENSIONS = frozenset({".docx", ".xlsx", ".pptx"})

SUPPORTED_DOCUMENT_EXTENSIONS = (
    frozenset({".pdf"}) | OFFICE_DOCUMENT_EXTENSIONS | TEXT_DOCUMENT_EXTENSIONS
)

_WORD_NAMESPACE = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"


def _docx_paragraph_text(p: ET.Element) -> Tuple[str, Optional[str]]:
    """Extract paragraph text and optional Word heading style from an XML <w:p> element."""
    style_name: Optional[str] = None
    p_pr = p.find(f"{_WORD_NAMESPACE}pPr")
    if p_pr is not None:
        p_style = p_pr.find(f"{_WORD_NAMESPACE}pStyle")
        if p_style is not None:
            val = p_style.attrib.get(f"{_WORD_NAMESPACE}val", "")
            if val.lower().startswith("heading") or val.lower() == "title":
                style_name = val

    parts: List[str] = []
    for elem in p.iter():
        if elem.tag == f"{_WORD_NAMESPACE}t" and elem.text:
            parts.append(elem.text)
        elif elem.tag == f"{_WORD_NAMESPACE}tab":
            parts.append("\t")
        elif elem.tag in (f"{_WORD_NAMESPACE}br", f"{_WORD_NAMESPACE}cr"):
            parts.append("\n")
    return "".join(parts).replace("\x00", "").strip(), style_name


def _docx_table_markdown(tbl: ET.Element) -> str:
    """Serialize a Word <w:tbl> element into a Markdown pipe table."""
    rows: List[List[str]] = []
    for tr in tbl.findall(f"{_WORD_NAMESPACE}tr"):
        row_cells: List[str] = []
        for tc in tr.findall(f"{_WORD_NAMESPACE}tc"):
            cell_parts = [
                _docx_paragraph_text(p)[0] for p in tc.findall(f"{_WORD_NAMESPACE}p")
            ]
            cell_text = " ".join(part for part in cell_parts if part)
            row_cells.append(cell_text.replace("|", "\\|"))
        if any(row_cells):
            rows.append(row_cells)

    if not rows:
        return ""
    col_count = max(len(r) for r in rows)
    padded = [r + [""] * (col_count - len(r)) for r in rows]
    header = "| " + " | ".join(padded[0]) + " |"
    sep = "| " + " | ".join("---" for _ in padded[0]) + " |"
    body = ["| " + " | ".join(r) + " |" for r in padded[1:]]
    return "\n".join([header, sep, *body])


def _extract_docx_segments(file_path: str) -> List[ParsedSegment]:
    """Extract heading-aware paragraphs and tables from a .docx OOXML archive."""
    try:
        with zipfile.ZipFile(file_path, "r") as archive:
            xml_names = [
                name
                for name in archive.namelist()
                if name == "word/document.xml"
                or (name.startswith("word/header") and name.endswith(".xml"))
                or (name.startswith("word/footer") and name.endswith(".xml"))
            ]
            if "word/document.xml" not in xml_names:
                raise DocumentConversionError(
                    "Invalid .docx archive: missing document.xml."
                )

            ordered_names = ["word/document.xml"] + sorted(
                n for n in xml_names if n != "word/document.xml"
            )
            segments: List[ParsedSegment] = []
            current_heading: Optional[str] = None
            buffer: List[str] = []

            def _flush() -> None:
                if buffer:
                    segments.append(
                        ParsedSegment(
                            text="\n\n".join(buffer),
                            section_heading=current_heading,
                        )
                    )
                    buffer.clear()

            for xml_name in ordered_names:
                raw_xml = archive.read(xml_name)
                root = ET.fromstring(raw_xml)
                body = root.find(f"{_WORD_NAMESPACE}body")
                container = body if body is not None else root

                for child in container:
                    if child.tag == f"{_WORD_NAMESPACE}p":
                        line, style_name = _docx_paragraph_text(child)
                        if not line:
                            continue
                        if style_name:
                            _flush()
                            current_heading = line
                            buffer.append(f"## {line}")
                        else:
                            buffer.append(line)
                    elif child.tag == f"{_WORD_NAMESPACE}tbl":
                        md_tbl = _docx_table_markdown(child)
                        if md_tbl:
                            buffer.append(md_tbl)
                    else:
                        for p in child.iter(f"{_WORD_NAMESPACE}p"):
                            line, _ = _docx_paragraph_text(p)
                            if line:
                                buffer.append(line)

            _flush()
            return segments
    except DocumentConversionError:
        raise
    except (zipfile.BadZipFile, ET.ParseError, KeyError, OSError) as exc:
        raise DocumentConversionError(f"Failed to parse .docx file: {exc}") from exc


def _extract_xlsx_segments(
    file_path: str, max_sheets: Optional[int] = None
) -> Tuple[List[ParsedSegment], int]:
    """Extract sheet-by-sheet Markdown tables from an .xlsx workbook via openpyxl."""
    try:
        import openpyxl  # type: ignore[import-untyped]
    except ImportError as exc:
        raise DocumentConversionError(
            "openpyxl is required to parse .xlsx spreadsheets."
        ) from exc

    try:
        wb = openpyxl.load_workbook(file_path, read_only=True, data_only=True)
    except Exception as exc:
        raise DocumentConversionError(f"Failed to open .xlsx workbook: {exc}") from exc

    try:
        sheet_names = list(wb.sheetnames)
        sheet_count = len(sheet_names)
        if isinstance(max_sheets, int) and max_sheets > 0 and sheet_count > max_sheets:
            raise PageLimitExceededError(
                f"Workbook has {sheet_count} sheets, exceeding the limit of {max_sheets}."
            )

        segments: List[ParsedSegment] = []
        for idx, sheet_name in enumerate(sheet_names, start=1):
            ws = wb[sheet_name]
            rows: List[List[str]] = []
            for raw_row in ws.iter_rows(values_only=True):
                cells = [
                    " ".join(str(val).replace("\x00", "").replace("|", "\\|").split())
                    if val is not None
                    else ""
                    for val in raw_row
                ]
                while cells and not cells[-1]:
                    cells.pop()
                if any(cells):
                    rows.append(cells)

            if not rows:
                continue

            col_count = max(len(r) for r in rows)
            padded = [r + [""] * (col_count - len(r)) for r in rows]
            header = "| " + " | ".join(padded[0]) + " |"
            sep = "| " + " | ".join("---" for _ in padded[0]) + " |"
            body = ["| " + " | ".join(r) + " |" for r in padded[1:]]
            md_table = "\n".join([f"## Sheet: {sheet_name}", "", header, sep, *body])
            segments.append(
                ParsedSegment(
                    text=md_table,
                    page_number=idx,
                    section_heading=sheet_name,
                )
            )
        return segments, sheet_count
    finally:
        wb.close()


def _extract_pptx_segments(
    file_path: str, max_slides: Optional[int] = None
) -> Tuple[List[ParsedSegment], int]:
    """Extract slide-by-slide text, tables, and speaker notes from a .pptx deck."""
    try:
        from pptx import Presentation  # type: ignore[import-untyped]
    except ImportError as exc:
        raise DocumentConversionError(
            "python-pptx is required to parse .pptx presentations."
        ) from exc

    try:
        prs = Presentation(file_path)
    except Exception as exc:
        raise DocumentConversionError(
            f"Failed to open .pptx presentation: {exc}"
        ) from exc

    slide_count = len(prs.slides)
    if isinstance(max_slides, int) and max_slides > 0 and slide_count > max_slides:
        raise PageLimitExceededError(
            f"Presentation has {slide_count} slides, exceeding the limit of {max_slides}."
        )

    segments: List[ParsedSegment] = []
    for slide_idx, slide in enumerate(prs.slides, start=1):
        title_text: Optional[str] = None
        if slide.shapes.title and slide.shapes.title.has_text_frame:
            raw_title = slide.shapes.title.text_frame.text.replace("\x00", "").strip()
            if raw_title:
                title_text = raw_title

        blocks: List[str] = []
        if title_text:
            blocks.append(f"## Slide {slide_idx}: {title_text}")

        for shape in slide.shapes:
            if shape.has_text_frame:
                if slide.shapes.title is not None and shape == slide.shapes.title:
                    continue
                paragraphs = [
                    p.text.replace("\x00", "").strip()
                    for p in shape.text_frame.paragraphs
                    if p.text and p.text.strip()
                ]
                if paragraphs:
                    blocks.append("\n".join(paragraphs))

            if shape.has_table:
                tbl_rows: List[List[str]] = []
                for row in shape.table.rows:
                    cells = [
                        " ".join(
                            cell.text.replace("\x00", "").replace("|", "\\|").split()
                        )
                        for cell in row.cells
                    ]
                    if any(cells):
                        tbl_rows.append(cells)
                if tbl_rows:
                    col_count = max(len(r) for r in tbl_rows)
                    padded = [r + [""] * (col_count - len(r)) for r in tbl_rows]
                    header = "| " + " | ".join(padded[0]) + " |"
                    sep = "| " + " | ".join("---" for _ in padded[0]) + " |"
                    body = ["| " + " | ".join(r) + " |" for r in padded[1:]]
                    blocks.append("\n".join([header, sep, *body]))

        if slide.has_notes_slide and slide.notes_slide.notes_text_frame:
            notes = (
                slide.notes_slide.notes_text_frame.text.replace("\x00", "").strip()
            )
            if notes:
                blocks.append(f"Speaker Notes: {notes}")

        slide_text = "\n\n".join(blocks).strip()
        if slide_text:
            segments.append(
                ParsedSegment(
                    text=slide_text,
                    page_number=slide_idx,
                    section_heading=title_text,
                )
            )

    return segments, slide_count


def _extract_plain_text(file_path: str) -> str:
    """Read UTF-8 / text files cleanly and strip NUL bytes."""
    try:
        raw_bytes = Path(file_path).read_bytes()
    except OSError as exc:
        raise DocumentConversionError(f"Failed to read file: {exc}") from exc

    for encoding in ("utf-8-sig", "utf-8", "cp1252", "latin-1"):
        try:
            text = raw_bytes.decode(encoding)
            return text.replace("\x00", "").strip()
        except UnicodeDecodeError:
            continue

    return raw_bytes.decode("utf-8", errors="replace").replace("\x00", "").strip()


def _extract_markdown_segments(text: str) -> List[ParsedSegment]:
    """Split Markdown files on top-level headings to preserve section metadata."""
    segments: List[ParsedSegment] = []
    current_heading: Optional[str] = None
    lines_buf: List[str] = []

    for line in text.splitlines():
        stripped = line.strip()
        if stripped.startswith(("# ", "## ", "### ")):
            if lines_buf:
                block = "\n".join(lines_buf).strip()
                if block:
                    segments.append(
                        ParsedSegment(text=block, section_heading=current_heading)
                    )
                lines_buf.clear()
            current_heading = stripped.lstrip("#").strip()
            lines_buf.append(line)
        else:
            lines_buf.append(line)

    if lines_buf:
        block = "\n".join(lines_buf).strip()
        if block:
            segments.append(ParsedSegment(text=block, section_heading=current_heading))

    return segments


def parse_document_segments(
    file_path: str,
    strategy: ParserStrategy = "speed",
    config: Optional[Dict[str, Any]] = None,
) -> Tuple[List[ParsedSegment], OutputFormat, Dict[str, Any]]:
    """Parse any supported document into structured segments, format, and metadata."""
    ext = os.path.splitext(file_path)[1].lower()
    cfg = config or {}
    max_pages = cfg.get("max_pages")

    if ext == ".doc":
        raise DocumentConversionError(
            "Legacy .doc files are not supported. Please save as .docx or .pdf."
        )

    if ext == ".pdf":
        parser = create_parser(strategy=strategy, config=cfg)
        segments, meta = parser.parse_segments(file_path)
        return segments, "md", meta

    if ext == ".docx":
        segments = _extract_docx_segments(file_path)
        if not segments:
            raise DocumentConversionError("No extractable text found in .docx file.")
        return segments, "md", {"page_count": None, "engine": "ooxml-docx"}

    if ext == ".xlsx":
        segments, sheet_count = _extract_xlsx_segments(
            file_path, max_sheets=max_pages if isinstance(max_pages, int) else None
        )
        if not segments:
            raise DocumentConversionError("No extractable data found in .xlsx workbook.")
        return segments, "md", {"page_count": sheet_count, "engine": "openpyxl"}

    if ext == ".pptx":
        segments, slide_count = _extract_pptx_segments(
            file_path, max_slides=max_pages if isinstance(max_pages, int) else None
        )
        if not segments:
            raise DocumentConversionError(
                "No extractable text found in .pptx presentation."
            )
        return segments, "md", {"page_count": slide_count, "engine": "python-pptx"}

    if ext in TEXT_DOCUMENT_EXTENSIONS:
        corpus = _extract_plain_text(file_path)
        if not corpus:
            raise DocumentConversionError("Uploaded text file is empty.")
        fmt: OutputFormat = "md" if ext in (".md", ".markdown") else "txt"
        segments = (
            _extract_markdown_segments(corpus)
            if fmt == "md"
            else [ParsedSegment(text=corpus)]
        )
        return segments, fmt, {"page_count": None, "engine": "utf8-text"}

    supported = ", ".join(sorted(SUPPORTED_DOCUMENT_EXTENSIONS))
    raise DocumentConversionError(
        f"Unsupported file type '{ext or 'unknown'}'. Supported formats: {supported}"
    )


def parse_document_file(
    file_path: str,
    strategy: ParserStrategy = "speed",
    config: Optional[Dict[str, Any]] = None,
) -> ParseResult:
    """Parse PDF, DOCX, XLSX, PPTX, TXT, MD, CSV, JSON, YAML, or LOG files into text."""
    segments, fmt, meta = parse_document_segments(
        file_path=file_path,
        strategy=strategy,
        config=config,
    )
    return segments_to_corpus(segments), fmt, meta
