'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
	MAX_PDF_LABEL,
	validateDocumentFile,
} from '@/src/features/documents/lib/documentUtils';
import {
	deleteRagDocuments,
	uploadRagDocumentWithProgress,
} from '@/src/features/documents/lib/ragClient';
import type {
	BulkUploadQueueItem,
	DocumentScopeType,
	DocumentVisibility,
	ParserStrategy,
	RagUploadResponse,
	UploadingFile,
} from '@/src/features/documents/types/documentTypes';
import { QuotaExceededError } from '@/src/lib/apiError';
import { useUploadStore } from '@/src/stores/document/uploadStore';

const MAX_CONCURRENT_UPLOADS = 3;

export interface UploadFilesOptions {
	files: File[] | FileList;
	scopeKey: string;
	conversationId?: string | null;
	scopeType?: DocumentScopeType;
	departmentId?: string | null;
	visibility?: DocumentVisibility;
	parserStrategy?: ParserStrategy;
	ensureConversationId?: (validFiles: File[]) => Promise<string | null>;
	onError?: (message: string, errorCode?: string) => void;
}

export interface BulkUploadOptions {
	files: File[] | FileList;
	scopeType?: DocumentScopeType;
	departmentId?: string | null;
	visibility?: DocumentVisibility;
	parserStrategy?: ParserStrategy;
	conversationId?: string | null;
	onItemUploaded?: (response: RagUploadResponse) => void;
	onQuotaError?: (message: string, errorCode?: string) => void;
}

async function runWithConcurrency<T>(
	items: readonly T[],
	concurrency: number,
	worker: (item: T) => Promise<void>,
): Promise<void> {
	if (items.length === 0) return;
	let nextIndex = 0;
	const workerCount = Math.min(concurrency, items.length);

	await Promise.all(
		Array.from({ length: workerCount }, async () => {
			while (nextIndex < items.length) {
				const currentIndex = nextIndex;
				nextIndex += 1;
				await worker(items[currentIndex]);
			}
		}),
	);
}

/**
 * Shared hook managing document validation, concurrency-3 progress-tracked
 * RAG indexing (both thread attachments and bulk vault uploads), and cleanup.
 */
export function useDocumentUpload() {
	const addFile = useUploadStore((s) => s.addFile);
	const updateFile = useUploadStore((s) => s.updateFile);
	const removeFile = useUploadStore((s) => s.removeFile);

	const [queueItems, setQueueItems] = useState<BulkUploadQueueItem[]>([]);
	const [isPaused, setIsPaused] = useState(false);

	const queueItemsRef = useRef<BulkUploadQueueItem[]>([]);
	const activeCountRef = useRef(0);
	const isPausedRef = useRef(false);
	const mountedRef = useRef(true);
	const pumpQueueRef = useRef<() => void>(() => {});
	const bulkCallbacksRef = useRef<{
		onItemUploaded?: (response: RagUploadResponse) => void;
		onQuotaError?: (message: string, errorCode?: string) => void;
	}>({});

	useEffect(() => {
		mountedRef.current = true;
		return () => {
			mountedRef.current = false;
		};
	}, []);

	const commitQueue = useCallback(
		(updater: (prev: BulkUploadQueueItem[]) => BulkUploadQueueItem[]) => {
			const next = updater(queueItemsRef.current);
			queueItemsRef.current = next;
			if (mountedRef.current) {
				setQueueItems(next);
			}
			return next;
		},
		[],
	);

	const updateQueueItem = useCallback(
		(id: string, partial: Partial<BulkUploadQueueItem>) => {
			commitQueue((prev) =>
				prev.map((item) => (item.id === id ? { ...item, ...partial } : item)),
			);
		},
		[commitQueue],
	);

	const pumpQueue = useCallback(() => {
		const startItem = (item: BulkUploadQueueItem) => {
			activeCountRef.current += 1;
			updateQueueItem(item.id, {
				status: 'uploading',
				progress: 0,
				error: undefined,
				errorCode: undefined,
			});

			void uploadRagDocumentWithProgress({
				file: item.file,
				scope_type: item.scopeType,
				conversation_id: item.conversationId ?? undefined,
				department_id: item.departmentId ?? undefined,
				visibility: item.visibility,
				chunk_size: 1000,
				chunk_overlap: 200,
				parser_strategy: item.parserStrategy,
				onProgress: (progress) => {
					updateQueueItem(item.id, { progress });
				},
			})
				.then((response) => {
					if (response.duplicate) {
						updateQueueItem(item.id, {
							status: 'duplicate',
							progress: 100,
							duplicate: true,
							error: 'Skipped duplicate file',
						});
					} else {
						updateQueueItem(item.id, {
							status: 'uploaded',
							progress: 100,
							duplicate: false,
							error: undefined,
						});
						bulkCallbacksRef.current.onItemUploaded?.(response);
					}
				})
				.catch((error) => {
					const message =
						error instanceof Error
							? error.message
							: `Failed to index document under ${MAX_PDF_LABEL}.`;
					const errorCode =
						error instanceof QuotaExceededError ? error.code : undefined;

					updateQueueItem(item.id, {
						status: 'error',
						progress: 0,
						error: message,
						errorCode,
					});

					if (errorCode) {
						bulkCallbacksRef.current.onQuotaError?.(message, errorCode);
					}
				})
				.finally(() => {
					activeCountRef.current = Math.max(0, activeCountRef.current - 1);
					if (mountedRef.current) {
						pumpQueueRef.current();
					}
				});
		};

		while (
			!isPausedRef.current &&
			activeCountRef.current < MAX_CONCURRENT_UPLOADS
		) {
			const nextQueued = queueItemsRef.current.find(
				(item) => item.status === 'queued',
			);
			if (!nextQueued) break;
			startItem(nextQueued);
		}
	}, [updateQueueItem]);

	useEffect(() => {
		pumpQueueRef.current = pumpQueue;
	}, [pumpQueue]);

	const enqueueBulkUpload = useCallback(
		({
			files,
			scopeType = 'vault',
			departmentId = null,
			visibility = 'all_members',
			parserStrategy = 'speed',
			conversationId = null,
			onItemUploaded,
			onQuotaError,
		}: BulkUploadOptions) => {
			const rawFiles = Array.from(files);
			if (rawFiles.length === 0) return;

			bulkCallbacksRef.current = {
				onItemUploaded,
				onQuotaError,
			};

			const newItems: BulkUploadQueueItem[] = rawFiles.map((file) => {
				const validationError = validateDocumentFile(file);
				return {
					id: crypto.randomUUID(),
					file,
					fileName: file.name,
					fileSize: file.size,
					progress: 0,
					status: validationError ? 'error' : 'queued',
					error: validationError ?? undefined,
					departmentId,
					visibility,
					parserStrategy,
					scopeType,
					conversationId,
				};
			});

			commitQueue((prev) => [...prev, ...newItems]);
			pumpQueue();
		},
		[commitQueue, pumpQueue],
	);

	const pauseQueue = useCallback(() => {
		isPausedRef.current = true;
		setIsPaused(true);
	}, []);

	const resumeQueue = useCallback(() => {
		isPausedRef.current = false;
		setIsPaused(false);
		pumpQueue();
	}, [pumpQueue]);

	const retryFailed = useCallback(() => {
		commitQueue((prev) =>
			prev.map((item) =>
				item.status === 'error' && !validateDocumentFile(item.file)
					? {
							...item,
							status: 'queued',
							progress: 0,
							error: undefined,
							errorCode: undefined,
						}
					: item,
			),
		);
		isPausedRef.current = false;
		setIsPaused(false);
		pumpQueue();
	}, [commitQueue, pumpQueue]);

	const clearFinished = useCallback(() => {
		commitQueue((prev) =>
			prev.filter(
				(item) => item.status === 'queued' || item.status === 'uploading',
			),
		);
	}, [commitQueue]);

	const removeQueueItem = useCallback(
		(id: string) => {
			commitQueue((prev) => prev.filter((item) => item.id !== id));
		},
		[commitQueue],
	);

	const resetQueue = useCallback(() => {
		isPausedRef.current = false;
		setIsPaused(false);
		commitQueue(() => []);
	}, [commitQueue]);

	const uploadFiles = useCallback(
		async ({
			files,
			scopeKey,
			conversationId,
			scopeType = 'thread',
			departmentId = null,
			visibility = 'all_members',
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
			if (scopeType === 'thread' && !targetConversationId && ensureConversationId) {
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

			if (scopeType === 'thread' && !targetConversationId) {
				onError?.('Failed to prepare conversation for upload.');
				return;
			}

			await runWithConcurrency(
				validFiles,
				MAX_CONCURRENT_UPLOADS,
				async (file) => {
					const tempId = crypto.randomUUID();
					addFile({
						id: tempId,
						file,
						progress: 0,
						status: 'uploading',
						fileId: '',
						fileName: file.name,
						scopeKey,
						scopeType,
						departmentId,
						visibility,
					});

					try {
						const response = await uploadRagDocumentWithProgress({
							file,
							scope_type: scopeType,
							conversation_id: targetConversationId,
							department_id: departmentId,
							visibility,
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
							conversationId: response.conversation_id ?? undefined,
							fileId: response.file_id,
							fileName: response.file_name,
							duplicate: response.duplicate,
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
				},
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
		queueItems,
		isPaused,
		enqueueBulkUpload,
		pauseQueue,
		resumeQueue,
		retryFailed,
		clearFinished,
		removeQueueItem,
		resetQueue,
	};
}
