import {
	deleteConversationMessagesFrom,
	editConversationMessage,
} from '@/src/features/chat/lib/chatHistory';
import { executeThreadStream } from '@/src/features/chat/lib/streamExecutor';
import {
	awaitPendingPersistence,
	clearAllPersistenceTracking,
	persistUserAndSyncId,
	unpersistedAssistantMessageIds,
	unpersistedUserMessageIds,
} from '@/src/features/chat/lib/threadPersistence';
import type { ChatModel } from '@/src/features/chat/types/chatModels';
import type {
	ChatSubmitPayload,
	Message,
} from '@/src/features/chat/types/chatTypes';
import { selectScopedFiles } from '@/src/features/documents/lib/documentUtils';
import type { AttachedFile } from '@/src/features/documents/types/documentTypes';
import { useChatThreadStore } from '@/src/stores/chat/chatThreadStore';

const abortControllers = new Map<string, AbortController>();
const streamRunIds = new Map<string, number>();

function createOptimisticAssistantMessage(model: ChatModel): Message {
	const id = crypto.randomUUID();
	return {
		id,
		clientKey: id,
		role: 'assistant',
		content: '',
		reasoning_content: '',
		model_name: model,
	};
}

function registerStreamRun(chatId: string) {
	const controller = new AbortController();
	const runId = (streamRunIds.get(chatId) ?? 0) + 1;
	abortControllers.set(chatId, controller);
	streamRunIds.set(chatId, runId);

	return {
		controller,
		isRunActive: () => streamRunIds.get(chatId) === runId,
		releaseController: () => {
			if (abortControllers.get(chatId) === controller) {
				abortControllers.delete(chatId);
			}
		},
	};
}

export interface StartThreadStreamParams extends ChatSubmitPayload {
	chatId: string;
}

/**
 * Starts a persistent SSE stream for `chatId` outside React's component lifecycle.
 * Safe across React 19 StrictMode remounts and route/tab switches.
 */
export async function startThreadStream({
	chatId,
	prompt,
	files,
	model,
}: StartThreadStreamParams): Promise<void> {
	const trimmed = prompt.trim();
	if (!trimmed) return;

	const existingThread = useChatThreadStore.getState().threads[chatId];
	if (abortControllers.has(chatId) || existingThread?.status === 'streaming') {
		return;
	}

	const { controller, isRunActive, releaseController } =
		registerStreamRun(chatId);

	const uploadedFiles = selectScopedFiles(files, chatId).filter(
		(f) => f.status === 'uploaded',
	);
	const attachedFiles: AttachedFile[] = uploadedFiles.map((f) => ({
		file_id: f.fileId,
		file_name: f.fileName,
		document_ids: f.documentIds,
	}));
	const uploadedFileIdsToRemove = uploadedFiles.map((f) => f.id);

	const userMsgId = crypto.randomUUID();
	const userMsg: Message = {
		id: userMsgId,
		clientKey: userMsgId,
		role: 'user',
		content: trimmed,
		attached_files: attachedFiles.length > 0 ? attachedFiles : undefined,
	};
	const assistantMsg = createOptimisticAssistantMessage(model);

	const baseMessages = existingThread?.messages ?? [];
	unpersistedUserMessageIds.add(userMsg.id);
	unpersistedAssistantMessageIds.add(assistantMsg.id);
	useChatThreadStore
		.getState()
		.beginThreadStream(chatId, userMsg, assistantMsg);

	await executeThreadStream({
		chatId,
		controller,
		requestMessages: [...baseMessages, userMsg],
		assistantMessageId: assistantMsg.id,
		model,
		isRunActive,
		releaseController,
		persistTask: () =>
			persistUserAndSyncId(chatId, userMsg, uploadedFileIdsToRemove),
	});
}

export interface EditThreadMessageParams {
	chatId: string;
	messageId: string;
	content: string;
	model: ChatModel;
}

/**
 * Edits a user message inline, truncates all subsequent turns in store and Postgres,
 * and streams a fresh response from that point.
 */
export async function editThreadMessage({
	chatId,
	messageId,
	content,
	model,
}: EditThreadMessageParams): Promise<void> {
	const trimmed = content.trim();
	if (!trimmed) return;

	const existingThread = useChatThreadStore.getState().threads[chatId];
	if (
		!existingThread ||
		abortControllers.has(chatId) ||
		existingThread.status === 'streaming'
	) {
		return;
	}

	const userIdx = existingThread.messages.findIndex(
		(m) => m.id === messageId && m.role === 'user',
	);
	if (userIdx === -1) return;

	const targetUserMsg = existingThread.messages[userIdx];
	const wasPersisted = !unpersistedUserMessageIds.has(targetUserMsg.id);
	const editedUserMsg: Message = { ...targetUserMsg, content: trimmed };
	const requestMessages = [
		...existingThread.messages.slice(0, userIdx),
		editedUserMsg,
	];
	const assistantMsg = createOptimisticAssistantMessage(model);

	const { controller, isRunActive, releaseController } =
		registerStreamRun(chatId);

	unpersistedAssistantMessageIds.add(assistantMsg.id);
	useChatThreadStore
		.getState()
		.beginThreadEdit(chatId, messageId, trimmed, assistantMsg);

	const persistTask = async () => {
		await awaitPendingPersistence(chatId);
		const latestUser = useChatThreadStore
			.getState()
			.threads[chatId]?.messages.find(
				(m) =>
					m.id === editedUserMsg.id ||
					(editedUserMsg.clientKey && m.clientKey === editedUserMsg.clientKey),
			);
		const resolvedId = latestUser?.id ?? editedUserMsg.id;

		if (!wasPersisted && unpersistedUserMessageIds.has(resolvedId)) {
			await persistUserAndSyncId(chatId, {
				...editedUserMsg,
				id: resolvedId,
			});
			return;
		}
		try {
			await editConversationMessage(chatId, resolvedId, trimmed);
		} catch (err) {
			const msg = err instanceof Error ? err.message.toLowerCase() : '';
			if (msg.includes('not found')) {
				unpersistedUserMessageIds.add(resolvedId);
				await persistUserAndSyncId(chatId, {
					...editedUserMsg,
					id: resolvedId,
				});
				return;
			}
			throw err;
		}
	};

	await executeThreadStream({
		chatId,
		controller,
		requestMessages,
		assistantMessageId: assistantMsg.id,
		model,
		isRunActive,
		releaseController,
		persistTask,
	});
}

/**
 * Retries any assistant turn (or the latest assistant turn if `targetAssistantId` is omitted)
 * using the caller's currently selected `model`, removing that turn and trailing turns from Postgres.
 */
export async function retryThreadMessage(
	chatId: string,
	model: ChatModel,
	targetAssistantId?: string,
): Promise<void> {
	const existingThread = useChatThreadStore.getState().threads[chatId];
	if (
		!existingThread ||
		abortControllers.has(chatId) ||
		existingThread.status === 'streaming'
	) {
		return;
	}

	let targetIdx = existingThread.messages.length;
	if (targetAssistantId) {
		const idx = existingThread.messages.findIndex(
			(m) => m.id === targetAssistantId,
		);
		if (idx === -1 || existingThread.messages[idx].role !== 'assistant') {
			return;
		}
		targetIdx = idx;
	} else {
		const last = existingThread.messages[existingThread.messages.length - 1];
		if (last?.role === 'assistant') {
			targetIdx = existingThread.messages.length - 1;
		}
	}

	const targetMsg =
		targetIdx < existingThread.messages.length
			? existingThread.messages[targetIdx]
			: undefined;
	const requestMessages = existingThread.messages.slice(0, targetIdx);

	const lastUserMsg = [...requestMessages]
		.reverse()
		.find((m) => m.role === 'user');
	if (!lastUserMsg) return;

	const { controller, isRunActive, releaseController } =
		registerStreamRun(chatId);

	const assistantMsg = createOptimisticAssistantMessage(model);
	const targetWasPersisted =
		Boolean(targetMsg) && !unpersistedAssistantMessageIds.has(targetMsg!.id);
	const userNeedsPersist = unpersistedUserMessageIds.has(lastUserMsg.id);
	unpersistedAssistantMessageIds.add(assistantMsg.id);

	useChatThreadStore
		.getState()
		.beginThreadRetry(chatId, assistantMsg, targetMsg?.id);

	const persistTask = async () => {
		await awaitPendingPersistence(chatId);
		const latestUser = useChatThreadStore
			.getState()
			.threads[chatId]?.messages.find(
				(m) =>
					m.id === lastUserMsg.id ||
					(lastUserMsg.clientKey && m.clientKey === lastUserMsg.clientKey),
			);
		const resolvedUserId = latestUser?.id ?? lastUserMsg.id;

		if (userNeedsPersist && unpersistedUserMessageIds.has(resolvedUserId)) {
			await persistUserAndSyncId(chatId, {
				...lastUserMsg,
				id: resolvedUserId,
			});
			return;
		}
		if (targetMsg && targetWasPersisted) {
			try {
				await deleteConversationMessagesFrom(chatId, targetMsg.id, true);
			} catch (err) {
				const msg = err instanceof Error ? err.message.toLowerCase() : '';
				if (!msg.includes('not found')) {
					throw err;
				}
			}
		}
	};

	await executeThreadStream({
		chatId,
		controller,
		requestMessages,
		assistantMessageId: assistantMsg.id,
		model,
		isRunActive,
		releaseController,
		persistTask,
	});
}

/**
 * Stops the active SSE stream for `chatId` when explicitly requested by the user.
 */
export function stopThreadStream(chatId: string): void {
	const controller = abortControllers.get(chatId);
	if (controller) {
		abortControllers.delete(chatId);
		controller.abort();
	}

	const thread = useChatThreadStore.getState().threads[chatId];
	if (thread?.status === 'streaming' && thread.streamingMessageId) {
		useChatThreadStore
			.getState()
			.completeThreadStream(chatId, thread.streamingMessageId, {
				dropIfEmpty: true,
			});
	}
}

/**
 * Aborts and removes any cached state/stream for a deleted conversation.
 */
export function deleteThreadStream(chatId: string): void {
	streamRunIds.set(chatId, (streamRunIds.get(chatId) ?? 0) + 1);
	stopThreadStream(chatId);
	useChatThreadStore.getState().clearThread(chatId);
}

/**
 * Aborts all in-flight streams and resets cached thread state (e.g., on sign-out or org switch).
 */
export function abortAllThreadStreams(): void {
	for (const [chatId, controller] of abortControllers.entries()) {
		streamRunIds.set(chatId, (streamRunIds.get(chatId) ?? 0) + 1);
		controller.abort();
	}
	abortControllers.clear();
	clearAllPersistenceTracking();
	useChatThreadStore.getState().resetAllThreads();
}
