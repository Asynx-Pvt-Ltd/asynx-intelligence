import { addConversationMessage } from '@/src/features/chat/lib/chatHistory';
import type { ChatModel } from '@/src/features/chat/types/chatModels';
import type {
	ChatSource,
	Message,
} from '@/src/features/chat/types/chatTypes';
import { useChatStore } from '@/src/stores/chat/chatStore';
import { useChatThreadStore } from '@/src/stores/chat/chatThreadStore';
import { useUploadStore } from '@/src/stores/document/uploadStore';

export const unpersistedUserMessageIds = new Set<string>();
export const unpersistedAssistantMessageIds = new Set<string>();

const persistenceQueues = new Map<string, Promise<void>>();

/**
 * Serializes Postgres message persistence operations per `chatId` so stops,
 * rapid follow-ups, edits, and retries never race or duplicate rows.
 */
export function enqueueThreadPersistence(
	chatId: string,
	task: () => Promise<void>,
): Promise<void> {
	const previous = persistenceQueues.get(chatId) ?? Promise.resolve();
	const next = previous.catch(() => undefined).then(task);
	const settled = next.then(
		() => {
			if (persistenceQueues.get(chatId) === settled) {
				persistenceQueues.delete(chatId);
			}
		},
		() => {
			if (persistenceQueues.get(chatId) === settled) {
				persistenceQueues.delete(chatId);
			}
		},
	);
	persistenceQueues.set(chatId, settled);
	return next;
}

/**
 * Waits for any in-flight persistence operations for `chatId` to settle.
 */
export async function awaitPendingPersistence(chatId: string): Promise<void> {
	const pending = persistenceQueues.get(chatId);
	if (!pending) return;
	await pending.catch(() => undefined);
}

export function sanitizeMessagesForRequest(messages: Message[]): Message[] {
	return messages.map((msg) => ({
		id: msg.id,
		role: msg.role,
		content: msg.content,
		...(msg.attached_files ? { attached_files: msg.attached_files } : {}),
		...(msg.reasoning_content
			? { reasoning_content: msg.reasoning_content }
			: {}),
		...(msg.model_name ? { model_name: msg.model_name } : {}),
		...(msg.usage ? { usage: msg.usage } : {}),
	}));
}

export function hasContentOrReasoning(
	content: string,
	reasoning: string,
): boolean {
	return content.trim().length > 0 || reasoning.trim().length > 0;
}

/**
 * Persists an optimistic user message and syncs its Postgres UUID into store
 * without changing `clientKey`, preserving mounted React state.
 */
export async function persistUserAndSyncId(
	chatId: string,
	userMsg: Message,
	uploadedFileIdsToRemove?: string[],
): Promise<void> {
	const saved = await addConversationMessage(chatId, {
		role: 'user',
		content: userMsg.content,
		attached_files: userMsg.attached_files ?? [],
	});
	unpersistedUserMessageIds.delete(userMsg.id);
	uploadedFileIdsToRemove?.forEach((id) =>
		useUploadStore.getState().removeFile(id),
	);
	if (saved.id) {
		useChatThreadStore.getState().replaceMessageId(chatId, userMsg.id, saved.id);
	}
}

/**
 * Persists a completed or stopped assistant reply and syncs its Postgres UUID.
 */
export async function persistAssistantReply(
	chatId: string,
	assistantMessageId: string,
	content: string,
	reasoning: string,
	model: ChatModel,
	sources?: ChatSource[],
): Promise<void> {
	if (!hasContentOrReasoning(content, reasoning)) return;

	try {
		const saved = await addConversationMessage(chatId, {
			role: 'assistant',
			content,
			reasoning_content: reasoning,
			model_name: model,
			attached_files: [],
			...(sources && sources.length > 0 ? { sources } : {}),
		});
		unpersistedAssistantMessageIds.delete(assistantMessageId);
		if (saved.id) {
			useChatThreadStore
				.getState()
				.replaceMessageId(chatId, assistantMessageId, saved.id);
		}
		useChatStore.getState().bumpConversationsDirty();
	} catch (err) {
		console.warn('Failed to persist assistant response:', err);
	}
}

export function clearAllPersistenceTracking(): void {
	persistenceQueues.clear();
	unpersistedUserMessageIds.clear();
	unpersistedAssistantMessageIds.clear();
}
