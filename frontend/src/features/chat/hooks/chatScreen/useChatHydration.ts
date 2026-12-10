import { useEffect, useState } from 'react';
import { useChatStore } from '@/src/stores/chat/chatStore';
import { getConversation, mapHistoryToUiMessages } from '../../lib/chatHistory';
import type { Message } from '../../types/chatTypes';

interface UseChatHydrationProps {
	chatId: string;
	setMessages: (messages: Message[]) => void;
}

/**
 * Hydrates persisted messages and vector index metadata whenever `chatId` changes.
 * Skips the blocking skeleton round-trip when arriving directly from StarterChatInput.
 */
export const useChatHydration = ({
	chatId,
	setMessages,
}: UseChatHydrationProps) => {
	const [isHydrating, setIsHydrating] = useState(
		() => !useChatStore.getState().pendingPrompt,
	);
	const [vectorIndex, setVectorIndex] = useState<string | undefined>();

	useEffect(() => {
		if (useChatStore.getState().pendingPrompt) {
			setIsHydrating(false);
			return;
		}

		let cancelled = false;
		setIsHydrating(true);

		const hydrate = async () => {
			try {
				const convo = await getConversation(chatId);
				if (!cancelled) {
					setMessages(mapHistoryToUiMessages(convo.messages ?? []));
					setVectorIndex(convo.vector_index || undefined);
				}
			} catch {
				if (!cancelled) setMessages([]);
			} finally {
				if (!cancelled) setIsHydrating(false);
			}
		};

		void hydrate();

		return () => {
			cancelled = true;
		};
	}, [chatId, setMessages]);

	return {
		isHydrating,
		vectorIndex,
	};
};
