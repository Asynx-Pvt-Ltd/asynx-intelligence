import type {
	ChatContextScope,
	ChatSource,
	Message,
} from '@/src/features/chat/types/chatTypes';

export interface ChatStoreProps {
	pendingPrompt: string;
	setPendingPrompt: (prompt: string) => void;
	clearPendingPrompt: () => void;
	conversationsDirty: number;
	bumpConversationsDirty: () => void;
}

export interface ChatSidebarStoreProps {
	isOpen: boolean;
	open: () => void;
	close: () => void;
	toggle: () => void;
	isMobileOpen: boolean;
	openMobile: () => void;
	closeMobile: () => void;
	toggleMobile: () => void;
}

export type ThreadStreamStatus = 'idle' | 'streaming' | 'error';

export interface ChatThreadEntry {
	messages: Message[];
	status: ThreadStreamStatus;
	streamingMessageId: string | null;
	error: string | null;
	errorCode: string | null;
	hasBackgroundError: boolean;
	hasHydrated: boolean;
	vectorIndex?: string;
}

export interface StreamChunkUpdate {
	token?: string;
	reasoning?: string;
	sources?: ChatSource[];
	reasoningDurationMs?: number;
	modelName: string;
}

export interface ChatThreadStoreState {
	threads: Record<string, ChatThreadEntry>;
	contextScopes: Record<string, ChatContextScope>;
	activeChatId: string | null;
	setActiveChatId: (chatId: string | null) => void;
	setContextScope: (
		scopeKey: string,
		updater:
			| Partial<ChatContextScope>
			| ((prev: ChatContextScope) => ChatContextScope),
	) => void;
	moveContextScope: (fromKey: string, toKey: string) => void;
	clearContextScope: (scopeKey: string) => void;
	hydrateThread: (
		chatId: string,
		messages: Message[],
		vectorIndex?: string,
	) => void;
	setThreadMessages: (
		chatId: string,
		updater: Message[] | ((prev: Message[]) => Message[]),
	) => void;
	beginThreadStream: (
		chatId: string,
		userMsg: Message,
		assistantMsg: Message,
	) => void;
	beginThreadEdit: (
		chatId: string,
		userMessageId: string,
		nextContent: string,
		assistantMsg: Message,
	) => void;
	beginThreadRetry: (
		chatId: string,
		assistantMsg: Message,
		targetAssistantId?: string,
	) => void;
	replaceMessageId: (
		chatId: string,
		tempId: string,
		persistedId: string,
	) => void;
	appendStreamChunk: (
		chatId: string,
		messageId: string,
		chunk: StreamChunkUpdate,
	) => void;
	completeThreadStream: (
		chatId: string,
		messageId: string,
		options?: { dropIfEmpty?: boolean },
	) => void;
	failThreadStream: (
		chatId: string,
		messageId: string,
		errorMessage: string,
		errorCode?: string,
	) => void;
	acknowledgeThreadError: (chatId: string) => void;
	clearThread: (chatId: string) => void;
	resetAllThreads: () => void;
}
