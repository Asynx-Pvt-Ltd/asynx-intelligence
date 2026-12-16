'use client';

import { useCallback } from 'react';
import {
	MAX_PDF_LABEL,
	validateDocumentFile,
} from '@/src/features/documents/lib/documentUtils';
import {
	deleteRagDocuments,
	uploadRagDocumentWithProgress,
} from '@/src/features/documents/lib/ragClient';
import type {
	ParserStrategy,
	UploadingFile,
} from '@/src/features/documents/types/documentTypes';
import { QuotaExceededError } from '@/src/lib/apiError';
import { useUploadStore } from '@/src/stores/document/uploadStore';

export interface UploadFilesOptions {
	files: File[] | FileList;
	scopeKey: string;
	conversationId?: string | null;
	parserStrategy?: ParserStrategy;
	ensureConversationId?: (validFiles: File[]) => Promise<string | null>;
	onError?: (message: string, errorCode?: string) => void;
}

/**
 * Shared hook managing PDF validation, progress-tracked RAG indexing, and
 * vector-store cleanup across starter, conversation, and documents views.
 */
export function useDocumentUpload() {
	const addFile = useUploadStore((s) => s.addFile);
	const updateFile = useUploadStore((s) => s.updateFile);
	const removeFile = useUploadStore((s) => s.removeFile);

	const uploadFiles = useCallback(
		async ({
			files,
			scopeKey,
			conversationId,
			parserStrategy = 'speed',
			ensureConversationId,
			onError,
		}: UploadFilesOptions): Promise<void> => {
			const rawFiles = Array.from(files);
			if (rawFiles.length === 0) return;

			const validFiles: File[] = [];
			for (const file of rawFiles) {
				const validationError = validateDocumentFile(file);
				if (validationError) {
					addFile({
						id: crypto.randomUUID(),
						file,
						progress: 0,
						status: 'error',
						fileId: '',
						fileName: file.name,
						scopeKey,
						error: validationError,
					});
					onError?.(validationError);
					continue;
				}
				validFiles.push(file);
			}

			if (validFiles.length === 0) return;

			let targetConversationId = conversationId ?? null;
			if (!targetConversationId && ensureConversationId) {
				try {
					targetConversationId = await ensureConversationId(validFiles);
				} catch (error) {
					const message =
						error instanceof Error
							? error.message
							: 'Failed to prepare document upload.';
					onError?.(message);
					return;
				}
			}

			if (!targetConversationId) {
				onError?.('Failed to prepare conversation for upload.');
				return;
			}

			await Promise.all(
				validFiles.map(async (file) => {
					const tempId = crypto.randomUUID();
					addFile({
						id: tempId,
						file,
						progress: 0,
						status: 'uploading',
						fileId: '',
						fileName: file.name,
						scopeKey,
					});

					try {
						const response = await uploadRagDocumentWithProgress({
							file,
							conversation_id: targetConversationId,
							chunk_size: 1000,
							chunk_overlap: 200,
							parser_strategy: parserStrategy,
							onProgress: (progress) =>
								updateFile(tempId, { progress, status: 'uploading' }),
						});

						updateFile(tempId, {
							progress: 100,
							status: 'uploaded',
							error: undefined,
							vectorIndex: response.vector_index,
							documentIds: response.document_ids,
							conversationId: response.conversation_id,
							fileId: response.file_id,
							fileName: response.file_name,
						});
					} catch (error) {
						const message =
							error instanceof Error
								? error.message
								: `Failed to index document. Verify it is a supported file under ${MAX_PDF_LABEL} and try again.`;
						const errorCode =
							error instanceof QuotaExceededError ? error.code : undefined;
						updateFile(tempId, {
							progress: 0,
							status: 'error',
							error: message,
							errorCode,
						});
						onError?.(message, errorCode);
					}
				}),
			);
		},
		[addFile, updateFile],
	);

	const removeUploadedFile = useCallback(
		async (
			file: UploadingFile,
			onError?: (message: string) => void,
		): Promise<void> => {
			removeFile(file.id);

			if (!file.documentIds || !file.vectorIndex) return;

			try {
				await deleteRagDocuments({
					vector_index: file.vectorIndex,
					document_ids: file.documentIds,
				});
			} catch (error) {
				const message =
					error instanceof Error
						? error.message
						: 'Failed to remove indexed document.';
				onError?.(message);
			}
		},
		[removeFile],
	);

	return {
		uploadFiles,
		removeUploadedFile,
	};
}
