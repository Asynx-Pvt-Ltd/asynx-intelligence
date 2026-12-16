import os
import xml.etree.ElementTree as ET
import zipfile
from pathlib import Path
from typing import Dict

from .base import DocumentConversionError, ParseResult
from .factory import ParserStrategy, create_parser

TEXT_DOCUMENT_EXTENSIONS = frozenset(
    {".txt", ".md", ".markdown", ".csv", ".json", ".log", ".yml", ".yaml"}
)

SUPPORTED_DOCUMENT_EXTENSIONS = frozenset({".pdf", ".docx"}) | TEXT_DOCUMENT_EXTENSIONS

_WORD_NAMESPACE = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"


def _extract_docx_text(file_path: str) -> str:
    """Extract paragraph text from a .docx OOXML archive without external binary deps."""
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
                raise DocumentConversionError("Invalid .docx archive: missing document.xml.")

            # Order main document body first, then headers/footers if present
            ordered_names = ["word/document.xml"] + sorted(
                n for n in xml_names if n != "word/document.xml"
            )
            paragraphs: list[str] = []
            for xml_name in ordered_names:
                raw_xml = archive.read(xml_name)
                root = ET.fromstring(raw_xml)
                for p in root.iter(f"{_WORD_NAMESPACE}p"):
                    parts: list[str] = []
                    for elem in p.iter():
                        if elem.tag == f"{_WORD_NAMESPACE}t" and elem.text:
                            parts.append(elem.text)
                        elif elem.tag == f"{_WORD_NAMESPACE}tab":
                            parts.append("\t")
                        elif elem.tag in (f"{_WORD_NAMESPACE}br", f"{_WORD_NAMESPACE}cr"):
                            parts.append("\n")
                    line = "".join(parts).replace("\x00", "").strip()
                    if line:
                        paragraphs.append(line)

            return "\n\n".join(paragraphs)
    except DocumentConversionError:
        raise
    except (zipfile.BadZipFile, ET.ParseError, KeyError, OSError) as exc:
        raise DocumentConversionError(f"Failed to parse .docx file: {exc}") from exc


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


def parse_document_file(
    file_path: str,
    strategy: ParserStrategy = "speed",
    config: Dict | None = None,
) -> ParseResult:
    """Parse PDF, DOCX, TXT, MD, CSV, JSON, YAML, or LOG files into extracted text."""
    ext = os.path.splitext(file_path)[1].lower()

    if ext == ".doc":
        raise DocumentConversionError(
            "Legacy .doc files are not supported. Please save as .docx or .pdf."
        )

    if ext == ".pdf":
        parser = create_parser(strategy=strategy, config=config)
        return parser.parse(file_path)

    if ext == ".docx":
        corpus = _extract_docx_text(file_path)
        if not corpus:
            raise DocumentConversionError("No extractable text found in .docx file.")
        return corpus, "md", {}

    if ext in TEXT_DOCUMENT_EXTENSIONS:
        corpus = _extract_plain_text(file_path)
        if not corpus:
            raise DocumentConversionError("Uploaded text file is empty.")
        fmt = "md" if ext in (".md", ".markdown") else "txt"
        return corpus, fmt, {}

    supported = ", ".join(sorted(SUPPORTED_DOCUMENT_EXTENSIONS))
    raise DocumentConversionError(
        f"Unsupported file type '{ext or 'unknown'}'. Supported formats: {supported}"
    )
