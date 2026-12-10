import { useCallback, useEffect, useRef, useState } from 'react';
import { selectScopedFiles } from '@/src/features/documents/lib/documentUtils';
import type { AttachedFile } from '@/src/features/documents/types/documentTypes';
import { useUploadStore } from '@/src/stores/document/uploadStore';
import { addConversationMessage } from '../../lib/chatHistory';
import { streamChatResponse } from '../../lib/chatStream';
import type {
	ChatRequest,
	ChatSubmitPayload,
	Message,
} from '../../types/chatTypes';

interface UseChatMessagesProps {
	chatId: string;
	streamRunIdRef: React.MutableRefObject<number>;
	messagesRef: React.MutableRefObject<Message[]>;
}

/**
 * Manages conversation message state, optimistic updates, SSE streaming,
 * cancellation, and persistence for the active chat thread.
 */
export const useChatMessages = ({
	chatId,
	streamRunIdRef,
	messagesRef,
}: UseChatMessagesProps) => {
	const [messages, setMessages] = useState<Message[]>([]);
	const [isLoading, setIsLoading] = useState(false);
	const [streamingIndex, setStreamingIndex] = useState<number | null>(null);
	const isLoadingRef = useRef(false);
	const abortControllerRef = useRef<AbortController | null>(null);

	useEffect(() => {
		return () => {
			abortControllerRef.current?.abort();
		};
	}, []);

	const stopStreaming = useCallback(() => {
		abortControllerRef.current?.abort();
		abortControllerRef.current = null;
		isLoadingRef.current = false;
		setIsLoading(false);
		setStreamingIndex(null);
	}, []);

	const sendMessage = useCallback(
		async ({ prompt, files, model }: ChatSubmitPayload) => {
			const trimmed = prompt.trim();
			if (!trimmed || isLoadingRef.current) return;

			const currentRunId = ++streamRunIdRef.current;
			const controller = new AbortController();
			abortControllerRef.current = controller;

			const uploadedFiles = selectScopedFiles(files, chatId).filter(
				(f) => f.status === 'uploaded',
			);

			const attachedFiles: AttachedFile[] = uploadedFiles.map((f) => ({
				file_id: f.fileId,
				file_name: f.fileName,
				document_ids: f.documentIds,
			}));

			const fileIdsToRemove = uploadedFiles.map((f) => f.id);

			const userMsg: Message = {
				id: crypto.randomUUID(),
				role: 'user',
				content: trimmed,
				attached_files: attachedFiles.length > 0 ? attachedFiles : undefined,
			};

			const assistantMsg: Message = {
				id: crypto.randomUUID(),
				role: 'assistant',
				content: '',
				reasoning_content: '',
				model_name: model,
			};

			const baseMessages = messagesRef.current;
			const assistantIndex = baseMessages.length + 1;
			const modelForThisRun = model;
			let reasoningStartMs: number | null = null;
			let reasoningDurationMs: number | undefined;

			isLoadingRef.current = true;
			setIsLoading(true);
			setStreamingIndex(assistantIndex);
			setMessages((prev) => [...prev, userMsg, assistantMsg]);

			try {
				const persistUserMessage = addConversationMessage(chatId, {
					role: 'user',
					content: userMsg.content,
					attached_files: attachedFiles,
				});

				const payload: ChatRequest = {
					messages: [...baseMessages, userMsg],
					conversation_id: chatId,
					model_name: modelForThisRun,
					k: 8,
					kwargs: {},
				};

				const [{ fullContent, fullReasoning, aborted }] = await Promise.all([
					streamChatResponse(
						payload,
						(chunk) => {
							if (streamRunIdRef.current !== currentRunId) return;
							if (!chunk.token && !chunk.reasoning) return;

							if (chunk.reasoning && reasoningStartMs === null) {
								reasoningStartMs = performance.now();
							}
							if (
								chunk.token &&
								reasoningStartMs !== null &&
								reasoningDurationMs === undefined
							) {
								reasoningDurationMs = Math.round(
									performance.now() - reasoningStartMs,
								);
							}

							setMessages((prev) => {
								const lastIndex = prev.length - 1;
								if (lastIndex < 0) return prev;
								const last = prev[lastIndex];
								if (last.role !== 'assistant') return prev;

								return [
									...prev.slice(0, lastIndex),
									{
										...last,
										content: last.content + (chunk.token ?? ''),
										reasoning_content:
											(last.reasoning_content ?? '') + (chunk.reasoning ?? ''),
										reasoning_duration_ms:
											reasoningDurationMs ?? last.reasoning_duration_ms,
										model_name: modelForThisRun,
									},
								];
							});
						},
						controller.signal,
					),
					persistUserMessage,
				]);

				if (streamRunIdRef.current !== currentRunId) return;
				setStreamingIndex(null);

				if (
					fullContent.trim().length > 0 ||
					fullReasoning.trim().length > 0
				) {
					await addConversationMessage(chatId, {
						role: 'assistant',
						content: fullContent,
						reasoning_content: fullReasoning,
						model_name: modelForThisRun,
						attached_files: [],
					});
				} else if (aborted) {
					setMessages((prev) => prev.slice(0, -1));
				}
			} catch (err) {
				if (streamRunIdRef.current !== currentRunId) return;
				if (
					controller.signal.aborted ||
					(err instanceof DOMException && err.name === 'AbortError')
				) {
					setMessages((prev) => {
						const last = prev[prev.length - 1];
						if (
							last?.role === 'assistant' &&
							!last.content.trim() &&
							!(last.reasoning_content ?? '').trim()
						) {
							return prev.slice(0, -1);
						}
						return prev;
					});
					setStreamingIndex(null);
					return;
				}

				setMessages((prev) => {
					const lastIndex = prev.length - 1;
					if (lastIndex < 0) return prev;
					const last = prev[lastIndex];
					if (last.role !== 'assistant') return prev;

					return [
						...prev.slice(0, lastIndex),
						{
							...last,
							content: 'Something went wrong while fetching the response.',
						},
					];
				});

				setStreamingIndex(null);
			} finally {
				if (abortControllerRef.current === controller) {
					abortControllerRef.current = null;
				}
				if (streamRunIdRef.current === currentRunId) {
					isLoadingRef.current = false;
					setIsLoading(false);
					fileIdsToRemove.forEach((id) =>
						useUploadStore.getState().removeFile(id),
					);
					setStreamingIndex(null);
				}
			}
		},
		[chatId, streamRunIdRef, messagesRef],
	);

	return {
		messages,
		setMessages,
		sendMessage,
		stopStreaming,
		isLoading,
		streamingIndex,
	};
};
