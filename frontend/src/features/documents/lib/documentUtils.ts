import type { UploadingFile } from '@/src/features/documents/types/documentTypes';

/** Maximum allowed document attachment size in bytes (25 MB). */
export const MAX_PDF_BYTES = 25 * 1024 * 1024;

/** Human-readable label for the maximum allowed document size. */
export const MAX_PDF_LABEL = '25 MB';

/** Supported uploadable document extensions across Chat UI and Documents. */
export const SUPPORTED_DOCUMENT_EXTENSIONS = [
	'.pdf',
	'.docx',
	'.xlsx',
	'.pptx',
	'.txt',
	'.md',
	'.markdown',
	'.csv',
	'.json',
	'.yml',
	'.yaml',
	'.log',
] as const;

export const SUPPORTED_DOCUMENT_LABEL = 'PDF, DOCX, XLSX, PPTX, TXT, MD, CSV';

export const DOCUMENT_ACCEPT = [
	...SUPPORTED_DOCUMENT_EXTENSIONS,
	'application/pdf',
	'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
	'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
	'application/vnd.openxmlformats-officedocument.presentationml.presentation',
	'text/plain',
	'text/markdown',
	'text/csv',
	'application/json',
	'application/x-yaml',
	'text/yaml',
].join(',');

export function getFileExtension(fileName: string): string {
	const idx = fileName.lastIndexOf('.');
	return idx >= 0 ? fileName.slice(idx).toLowerCase() : '';
}

/**
 * Returns a short uppercase format badge label for a document filename (e.g. `PDF`, `XLSX`).
 */
export function getDocumentFormatLabel(fileName: string): string {
	const ext = getFileExtension(fileName);
	if (!ext) return 'FILE';
	const normalized = ext.slice(1).toUpperCase();
	return normalized === 'MARKDOWN' ? 'MD' : normalized;
}

export function isSupportedDocumentExtension(fileName: string): boolean {
	const ext = getFileExtension(fileName);
	return (SUPPORTED_DOCUMENT_EXTENSIONS as readonly string[]).includes(ext);
}

/**
 * Validates that a selected file has an allowed document extension, is non-empty,
 * and stays within the allowed size limit. Returns an error message or `null`.
 */
export function validateDocumentFile(file: File): string | null {
	const ext = getFileExtension(file.name);
	if (ext === '.doc') {
		return 'Legacy .doc files are not supported — please save as .docx or .pdf.';
	}

	if (!isSupportedDocumentExtension(file.name)) {
		return `Unsupported file type. Supported formats: ${SUPPORTED_DOCUMENT_LABEL}.`;
	}

	if (file.size === 0) {
		return 'Uploaded file is empty.';
	}
	if (file.size > MAX_PDF_BYTES) {
		return `File exceeds ${MAX_PDF_LABEL} limit.`;
	}
	return null;
}

/** Backward-compatible alias for `validateDocumentFile`. */
export const validatePdfFile = validateDocumentFile;

/**
 * Formats a byte count into a compact human-readable file size string.
 */
export function formatFileSize(bytes: number): string {
	if (bytes < 1024) return `${bytes} B`;
	const sizeKB = Math.round(bytes / 1024);
	return sizeKB > 1024
		? `${(sizeKB / 1024).toFixed(1)} MB`
		: `${sizeKB} KB`;
}

/**
 * Selects uploaded/uploading files belonging to a given UI scope or conversation ID.
 */
export function selectScopedFiles(
	files: UploadingFile[],
	scopeKey: string,
): UploadingFile[] {
	return files.filter(
		(f) =>
			(f.scopeKey ?? 'starter') === scopeKey || f.conversationId === scopeKey,
	);
}
