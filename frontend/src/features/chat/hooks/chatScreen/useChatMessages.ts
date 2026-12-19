import { useAuth } from '@clerk/nextjs';
import { useCallback } from 'react';
import {
	editThreadMessage,
	retryThreadMessage,
	startThreadStream,
	stopThreadStream,
} from '@/src/features/chat/lib/threadStreamManager';
import type { ChatModel } from '@/src/features/chat/types/chatModels';
import type { ChatSubmitPayload, Message } from '@/src/features/chat/types/chatTypes';
import {
	EMPTY_THREAD_MESSAGES,
	useChatThreadStore,
} from '@/src/stores/chat/chatThreadStore';
import { resolveOrgChatModel } from '@/src/stores/org/orgAiConfigStore';

interface UseChatMessagesProps {
	chatId: string;
}

/**
 * Selects persistent thread messages and streaming state for `chatId` from
 * `useChatThreadStore` and binds stream lifecycle, edit, and retry actions.
 */
export const useChatMessages = ({ chatId }: UseChatMessagesProps) => {
	const { orgId } = useAuth();
	const messages = useChatThreadStore(
		(state) => state.threads[chatId]?.messages ?? EMPTY_THREAD_MESSAGES,
	);
	const isLoading = useChatThreadStore(
		(state) => state.threads[chatId]?.status === 'streaming',
	);
	const streamingMessageId = useChatThreadStore(
		(state) => state.threads[chatId]?.streamingMessageId ?? null,
	);
	const threadError = useChatThreadStore(
		(state) => state.threads[chatId]?.error ?? null,
	);

	const setMessages = useCallback(
		(updater: Message[] | ((prev: Message[]) => Message[])) => {
			useChatThreadStore.getState().setThreadMessages(chatId, updater);
		},
		[chatId],
	);

	const sendMessage = useCallback(
		async ({ prompt, files, model }: ChatSubmitPayload) => {
			const effectiveModel = await resolveOrgChatModel(orgId, model);
			await startThreadStream({
				chatId,
				prompt,
				files,
				model: effectiveModel,
			});
		},
		[chatId, orgId],
	);

	const stopStreaming = useCallback(() => {
		stopThreadStream(chatId);
	}, [chatId]);

	const editMessage = useCallback(
		async (messageId: string, content: string, model: ChatModel) => {
			const effectiveModel = await resolveOrgChatModel(orgId, model);
			await editThreadMessage({
				chatId,
				messageId,
				content,
				model: effectiveModel,
			});
		},
		[chatId, orgId],
	);

	const retryMessage = useCallback(
		async (model: ChatModel, targetAssistantId?: string) => {
			const effectiveModel = await resolveOrgChatModel(orgId, model);
			await retryThreadMessage(chatId, effectiveModel, targetAssistantId);
		},
		[chatId, orgId],
	);

	return {
		messages,
		setMessages,
		sendMessage,
		stopStreaming,
		editMessage,
		retryMessage,
		isLoading,
		streamingMessageId,
		threadError,
	};
};
