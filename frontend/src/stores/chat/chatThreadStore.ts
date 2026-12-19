import { create } from 'zustand';
import type {
	ChatContextScope,
	Message,
} from '@/src/features/chat/types/chatTypes';
import type {
	ChatThreadEntry,
	ChatThreadStoreState,
	StreamChunkUpdate,
} from '@/src/stores/chat/types';

export const EMPTY_THREAD_MESSAGES: Message[] = [];

export const DEFAULT_CHAT_CONTEXT_SCOPE: ChatContextScope = {
	departmentIds: [],
	documentIds: [],
	strictGrounding: false,
};

function createDefaultThread(): ChatThreadEntry {
	return {
		messages: EMPTY_THREAD_MESSAGES,
		status: 'idle',
		streamingMessageId: null,
		error: null,
		errorCode: null,
		hasBackgroundError: false,
		hasHydrated: false,
	};
}

function hasAssistantContent(msg: Message): boolean {
	return Boolean(
		msg.content.trim().length > 0 ||
			(msg.reasoning_content && msg.reasoning_content.trim().length > 0),
	);
}

/**
 * Global Zustand store holding per-thread messages, streaming status, context scope,
 * and hydration metadata keyed by `chatId` so streams persist across route and tab switches.
 */
export const useChatThreadStore = create<ChatThreadStoreState>((set) => ({
	threads: {},
	contextScopes: {},
	activeChatId: null,

	setActiveChatId: (chatId) =>
		set((state) =>
			state.activeChatId === chatId ? state : { activeChatId: chatId },
		),

	setContextScope: (scopeKey, updater) =>
		set((state) => {
			const current =
				state.contextScopes[scopeKey] ?? DEFAULT_CHAT_CONTEXT_SCOPE;
			const next =
				typeof updater === 'function'
					? updater(current)
					: { ...current, ...updater };
			return {
				contextScopes: {
					...state.contextScopes,
					[scopeKey]: next,
				},
			};
		}),

	moveContextScope: (fromKey, toKey) =>
		set((state) => {
			if (fromKey === toKey) return state;
			const source = state.contextScopes[fromKey];
			if (!source) return state;
			const nextScopes = { ...state.contextScopes };
			nextScopes[toKey] = source;
			delete nextScopes[fromKey];
			return { contextScopes: nextScopes };
		}),

	clearContextScope: (scopeKey) =>
		set((state) => {
			if (!(scopeKey in state.contextScopes)) return state;
			const nextScopes = { ...state.contextScopes };
			delete nextScopes[scopeKey];
			return { contextScopes: nextScopes };
		}),

	hydrateThread: (chatId, messages, vectorIndex) =>
		set((state) => {
			const existing = state.threads[chatId];
			if (
				existing &&
				(existing.status === 'streaming' ||
					existing.hasHydrated ||
					existing.messages.length > 0)
			) {
				if (vectorIndex && !existing.vectorIndex) {
					return {
						threads: {
							...state.threads,
							[chatId]: { ...existing, vectorIndex },
						},
					};
				}
				return state;
			}

			return {
				threads: {
					...state.threads,
					[chatId]: {
						messages,
						status: 'idle',
						streamingMessageId: null,
						error: null,
						errorCode: null,
						hasBackgroundError: false,
						hasHydrated: true,
						vectorIndex,
					},
				},
			};
		}),

	setThreadMessages: (chatId, updater) =>
		set((state) => {
			const current = state.threads[chatId] ?? createDefaultThread();
			const nextMessages =
				typeof updater === 'function' ? updater(current.messages) : updater;

			return {
				threads: {
					...state.threads,
					[chatId]: {
						...current,
						messages: nextMessages,
						hasHydrated: true,
					},
				},
			};
		}),

	beginThreadStream: (chatId, userMsg, assistantMsg) =>
		set((state) => {
			const current = state.threads[chatId] ?? createDefaultThread();
			return {
				threads: {
					...state.threads,
					[chatId]: {
						...current,
						messages: [...current.messages, userMsg, assistantMsg],
						status: 'streaming',
						streamingMessageId: assistantMsg.id,
						error: null,
						errorCode: null,
						hasBackgroundError: false,
						hasHydrated: true,
					},
				},
			};
		}),

	beginThreadEdit: (chatId, userMessageId, nextContent, assistantMsg) =>
		set((state) => {
			const current = state.threads[chatId];
			if (!current) return state;

			const idx = current.messages.findIndex((m) => m.id === userMessageId);
			if (idx === -1 || current.messages[idx].role !== 'user') return state;

			const truncated = current.messages.slice(0, idx + 1);
			truncated[idx] = {
				...truncated[idx],
				content: nextContent,
				error: undefined,
				errorCode: undefined,
			};

			return {
				threads: {
					...state.threads,
					[chatId]: {
						...current,
						messages: [...truncated, assistantMsg],
						status: 'streaming',
						streamingMessageId: assistantMsg.id,
						error: null,
						errorCode: null,
						hasBackgroundError: false,
						hasHydrated: true,
					},
				},
			};
		}),

	beginThreadRetry: (chatId, assistantMsg, targetAssistantId) =>
		set((state) => {
			const current = state.threads[chatId] ?? createDefaultThread();
			let baseMessages = current.messages;

			if (targetAssistantId) {
				const idx = baseMessages.findIndex((m) => m.id === targetAssistantId);
				if (idx !== -1) {
					baseMessages = baseMessages.slice(0, idx);
				}
			} else {
				const last = baseMessages[baseMessages.length - 1];
				if (
					last?.role === 'assistant' &&
					(Boolean(last.error) || !hasAssistantContent(last))
				) {
					baseMessages = baseMessages.slice(0, -1);
				}
			}

			return {
				threads: {
					...state.threads,
					[chatId]: {
						...current,
						messages: [...baseMessages, assistantMsg],
						status: 'streaming',
						streamingMessageId: assistantMsg.id,
						error: null,
						errorCode: null,
						hasBackgroundError: false,
						hasHydrated: true,
					},
				},
			};
		}),

	replaceMessageId: (chatId, tempId, persistedId) =>
		set((state) => {
			if (!persistedId || tempId === persistedId) return state;
			const current = state.threads[chatId];
			if (!current) return state;

			let changed = false;
			const nextMessages = current.messages.map((m) => {
				if (m.id !== tempId) return m;
				changed = true;
				return { ...m, id: persistedId, clientKey: m.clientKey ?? tempId };
			});

			if (!changed) return state;

			return {
				threads: {
					...state.threads,
					[chatId]: {
						...current,
						messages: nextMessages,
						streamingMessageId:
							current.streamingMessageId === tempId
								? persistedId
								: current.streamingMessageId,
					},
				},
			};
		}),

	appendStreamChunk: (chatId, messageId, chunk: StreamChunkUpdate) =>
		set((state) => {
			const current = state.threads[chatId];
			if (!current || current.status !== 'streaming') return state;

			const idx = current.messages.findIndex((m) => m.id === messageId);
			if (idx === -1) return state;

			const target = current.messages[idx];
			if (target.role !== 'assistant') return state;

			const updated: Message = {
				...target,
				content: target.content + (chunk.token ?? ''),
				reasoning_content:
					(target.reasoning_content ?? '') + (chunk.reasoning ?? ''),
				sources:
					chunk.sources && chunk.sources.length > 0
						? chunk.sources
						: target.sources,
				reasoning_duration_ms:
					chunk.reasoningDurationMs ?? target.reasoning_duration_ms,
				model_name: chunk.modelName,
			};

			const nextMessages = [...current.messages];
			nextMessages[idx] = updated;

			return {
				threads: {
					...state.threads,
					[chatId]: {
						...current,
						messages: nextMessages,
					},
				},
			};
		}),

	completeThreadStream: (chatId, messageId, options) =>
		set((state) => {
			const current = state.threads[chatId];
			if (!current) return state;

			let nextMessages = current.messages;
			if (options?.dropIfEmpty) {
				const last = current.messages[current.messages.length - 1];
				if (last?.id === messageId && !hasAssistantContent(last)) {
					nextMessages = current.messages.slice(0, -1);
				}
			}

			return {
				threads: {
					...state.threads,
					[chatId]: {
						...current,
						messages: nextMessages,
						status: 'idle',
						streamingMessageId: null,
						error: null,
						errorCode: null,
					},
				},
			};
		}),

	failThreadStream: (chatId, messageId, errorMessage, errorCode) =>
		set((state) => {
			const current = state.threads[chatId];
			if (!current) return state;

			const nextMessages = current.messages.map((m) =>
				m.id === messageId ? { ...m, error: errorMessage, errorCode } : m,
			);
			const isBackground = state.activeChatId !== chatId;

			return {
				threads: {
					...state.threads,
					[chatId]: {
						...current,
						messages: nextMessages,
						status: 'error',
						streamingMessageId: null,
						error: errorMessage,
						errorCode: errorCode ?? null,
						hasBackgroundError: isBackground ? true : current.hasBackgroundError,
					},
				},
			};
		}),

	acknowledgeThreadError: (chatId) =>
		set((state) => {
			const current = state.threads[chatId];
			if (!current || !current.hasBackgroundError) return state;

			return {
				threads: {
					...state.threads,
					[chatId]: {
						...current,
						hasBackgroundError: false,
					},
				},
			};
		}),

	clearThread: (chatId) =>
		set((state) => {
			const hasThread = chatId in state.threads;
			const hasScope = chatId in state.contextScopes;
			if (!hasThread && !hasScope) return state;
			const nextThreads = { ...state.threads };
			const nextScopes = { ...state.contextScopes };
			delete nextThreads[chatId];
			delete nextScopes[chatId];
			return { threads: nextThreads, contextScopes: nextScopes };
		}),

	resetAllThreads: () =>
		set({
			threads: {},
			contextScopes: {},
			activeChatId: null,
		}),
}));
