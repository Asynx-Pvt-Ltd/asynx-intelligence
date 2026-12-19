import {
	QuotaExceededError,
	streamChatResponse,
} from '@/src/features/chat/lib/chatStream';
import {
	enqueueThreadPersistence,
	hasContentOrReasoning,
	persistAssistantReply,
	sanitizeMessagesForRequest,
} from '@/src/features/chat/lib/threadPersistence';
import type { ChatModel } from '@/src/features/chat/types/chatModels';
import type {
	ChatRequest,
	ChatSource,
	Message,
} from '@/src/features/chat/types/chatTypes';
import { useChatThreadStore } from '@/src/stores/chat/chatThreadStore';

export interface ExecuteThreadStreamParams {
	chatId: string;
	controller: AbortController;
	requestMessages: Message[];
	assistantMessageId: string;
	model: ChatModel;
	persistTask?: () => Promise<void>;
	isRunActive: () => boolean;
	releaseController: () => void;
}

/**
 * Executes a single SSE thread stream with RAF-batched store updates,
 * scoped RAG context parameters, cancellation handling, and post-stream persistence.
 */
export async function executeThreadStream({
	chatId,
	controller,
	requestMessages,
	assistantMessageId,
	model,
	persistTask,
	isRunActive,
	releaseController,
}: ExecuteThreadStreamParams): Promise<void> {
	let reasoningStartMs: number | null = null;
	let reasoningDurationMs: number | undefined;
	let bufferedToken = '';
	let bufferedReasoning = '';
	let bufferedSources: ChatSource[] | undefined;
	let flushHandle: number | ReturnType<typeof setTimeout> | null = null;

	const clearScheduledFlush = () => {
		if (flushHandle === null) return;
		if (
			typeof window !== 'undefined' &&
			typeof cancelAnimationFrame === 'function'
		) {
			cancelAnimationFrame(flushHandle as number);
		} else {
			clearTimeout(flushHandle);
		}
		flushHandle = null;
	};

	const flushChunks = () => {
		clearScheduledFlush();
		if (!bufferedToken && !bufferedReasoning && !bufferedSources) return;
		if (!isRunActive()) {
			bufferedToken = '';
			bufferedReasoning = '';
			bufferedSources = undefined;
			return;
		}
		const tokenToFlush = bufferedToken;
		const reasoningToFlush = bufferedReasoning;
		const sourcesToFlush = bufferedSources;
		bufferedToken = '';
		bufferedReasoning = '';
		bufferedSources = undefined;

		useChatThreadStore
			.getState()
			.appendStreamChunk(chatId, assistantMessageId, {
				token: tokenToFlush || undefined,
				reasoning: reasoningToFlush || undefined,
				sources: sourcesToFlush,
				reasoningDurationMs,
				modelName: model,
			});
	};

	const scheduleFlush = () => {
		if (flushHandle !== null) return;
		if (
			typeof window !== 'undefined' &&
			typeof requestAnimationFrame === 'function'
		) {
			flushHandle = requestAnimationFrame(flushChunks);
		} else {
			flushHandle = setTimeout(flushChunks, 16);
		}
	};

	try {
		const scope = useChatThreadStore.getState().contextScopes[chatId];
		const payload: ChatRequest = {
			messages: sanitizeMessagesForRequest(requestMessages),
			conversation_id: chatId,
			model_name: model,
			k: 8,
			kwargs: {},
			...(scope?.departmentIds.length
				? { department_ids: scope.departmentIds }
				: {}),
			...(scope?.documentIds.length
				? { document_ids: scope.documentIds }
				: {}),
			...(scope?.strictGrounding ? { strict_grounding: true } : {}),
		};

		const persistPromise = persistTask
			? enqueueThreadPersistence(chatId, persistTask)
			: Promise.resolve();

		const [{ fullContent, fullReasoning, sources, aborted }] =
			await Promise.all([
				streamChatResponse(
					payload,
					(chunk) => {
						if (!isRunActive() || controller.signal.aborted) {
							return;
						}
						if (!chunk.token && !chunk.reasoning && !chunk.sources) return;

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

						if (chunk.token) bufferedToken += chunk.token;
						if (chunk.reasoning) bufferedReasoning += chunk.reasoning;
						if (chunk.sources && chunk.sources.length > 0) {
							bufferedSources = chunk.sources;
						}
						scheduleFlush();
					},
					controller.signal,
				),
				persistPromise,
			]);

		flushChunks();

		if (!isRunActive()) return;

		if (hasContentOrReasoning(fullContent, fullReasoning)) {
			useChatThreadStore
				.getState()
				.completeThreadStream(chatId, assistantMessageId);
			await enqueueThreadPersistence(chatId, () =>
				persistAssistantReply(
					chatId,
					assistantMessageId,
					fullContent,
					fullReasoning,
					model,
					sources,
				),
			);
			return;
		}

		if (aborted || controller.signal.aborted) {
			useChatThreadStore
				.getState()
				.completeThreadStream(chatId, assistantMessageId, {
					dropIfEmpty: true,
				});
			return;
		}

		throw new Error('The model provider did not return a complete response.');
	} catch (err) {
		flushChunks();
		if (
			controller.signal.aborted ||
			(err instanceof DOMException && err.name === 'AbortError')
		) {
			const thread = useChatThreadStore.getState().threads[chatId];
			const targetMsg = thread?.messages.find(
				(m) =>
					m.id === assistantMessageId || m.clientKey === assistantMessageId,
			);
			if (isRunActive()) {
				useChatThreadStore
					.getState()
					.completeThreadStream(chatId, assistantMessageId, {
						dropIfEmpty: true,
					});
			}

			if (
				targetMsg &&
				hasContentOrReasoning(
					targetMsg.content,
					targetMsg.reasoning_content ?? '',
				)
			) {
				await enqueueThreadPersistence(chatId, () =>
					persistAssistantReply(
						chatId,
						targetMsg.id,
						targetMsg.content,
						targetMsg.reasoning_content ?? '',
						model,
						targetMsg.sources,
					),
				);
			}
			return;
		}

		if (!controller.signal.aborted) {
			controller.abort();
		}
		if (!isRunActive()) return;

		const errorMessage =
			err instanceof Error && err.message.trim()
				? err.message.trim()
				: 'The model provider did not return a complete response.';
		const errorCode =
			err instanceof QuotaExceededError ? err.code : undefined;

		useChatThreadStore
			.getState()
			.failThreadStream(chatId, assistantMessageId, errorMessage, errorCode);
	} finally {
		clearScheduledFlush();
		releaseController();
	}
}
