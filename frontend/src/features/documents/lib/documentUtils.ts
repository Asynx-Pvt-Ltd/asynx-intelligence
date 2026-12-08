import type { UploadingFile } from '@/src/features/documents/types/documentTypes';

/** Maximum allowed PDF attachment size in bytes (25 MB). */
export const MAX_PDF_BYTES = 25 * 1024 * 1024;

/** Human-readable label for the maximum allowed PDF size. */
export const MAX_PDF_LABEL = '25 MB';

/**
 * Validates that a selected file is a non-empty PDF within the allowed size limit.
 * Returns a user-facing error message if invalid, or `null` when valid.
 */
export function validatePdfFile(file: File): string | null {
	const isPdf =
		file.type === 'application/pdf' ||
		file.name.toLowerCase().endsWith('.pdf');

	if (!isPdf) {
		return 'Only PDF files are supported.';
	}
	if (file.size === 0) {
		return 'Uploaded file is empty.';
	}
	if (file.size > MAX_PDF_BYTES) {
		return `File exceeds ${MAX_PDF_LABEL} limit.`;
	}
	return null;
}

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
