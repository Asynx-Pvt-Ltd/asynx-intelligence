import { useAuth } from '@clerk/nextjs';
import { useCallback, useEffect, useState } from 'react';
import {
	getConversation,
	mapHistoryToUiMessages,
} from '@/src/features/chat/lib/chatHistory';
import { useChatThreadStore } from '@/src/stores/chat/chatThreadStore';

interface UseChatHydrationProps {
	chatId: string;
}

/**
 * Hydrates persisted messages and vector index metadata for `chatId` when not
 * already cached or actively streaming in `useChatThreadStore`.
 */
export const useChatHydration = ({ chatId }: UseChatHydrationProps) => {
	const { isLoaded, isSignedIn, orgId } = useAuth();
	const hasHydrated = useChatThreadStore(
		(state) => state.threads[chatId]?.hasHydrated ?? false,
	);
	const isStreaming = useChatThreadStore(
		(state) => state.threads[chatId]?.status === 'streaming',
	);
	const hasMessages = useChatThreadStore(
		(state) => (state.threads[chatId]?.messages.length ?? 0) > 0,
	);
	const vectorIndex = useChatThreadStore(
		(state) => state.threads[chatId]?.vectorIndex,
	);

	const shouldSkipFetch = hasHydrated || isStreaming || hasMessages;
	const [isFetching, setIsFetching] = useState(() => !shouldSkipFetch);
	const [loadError, setLoadError] = useState<string | null>(null);
	const [retryCount, setRetryCount] = useState(0);

	const retryHydration = useCallback(() => {
		setLoadError(null);
		setRetryCount((prev) => prev + 1);
	}, []);

	const [prevScope, setPrevScope] = useState(`${chatId}:${orgId ?? ''}`);
	const scopeKey = `${chatId}:${orgId ?? ''}`;
	if (prevScope !== scopeKey) {
		setPrevScope(scopeKey);
		setLoadError(null);
	}

	useEffect(() => {
		if (!isLoaded || !isSignedIn || !orgId) {
			return;
		}

		let cancelled = false;

		const hydrate = async () => {
			const snapshot = useChatThreadStore.getState().threads[chatId];
			if (
				snapshot?.hasHydrated ||
				snapshot?.status === 'streaming' ||
				(snapshot?.messages.length ?? 0) > 0
			) {
				setIsFetching(false);
				setLoadError(null);
				return;
			}

			setIsFetching(true);
			setLoadError(null);
			try {
				const convo = await getConversation(chatId);
				if (!cancelled) {
					useChatThreadStore
						.getState()
						.hydrateThread(
							chatId,
							mapHistoryToUiMessages(convo.messages ?? []),
							convo.vector_index || undefined,
						);
					setLoadError(null);
				}
			} catch (err) {
				if (!cancelled) {
					setLoadError(
						err instanceof Error && err.message.trim()
							? err.message.trim()
							: 'Unable to load this conversation.',
					);
				}
			} finally {
				if (!cancelled) setIsFetching(false);
			}
		};

		void hydrate();

		return () => {
			cancelled = true;
		};
	}, [chatId, isLoaded, isSignedIn, orgId, retryCount]);

	return {
		isHydrating: !shouldSkipFetch && (isFetching || !isLoaded),
		vectorIndex,
		loadError,
		retryHydration,
	};
};
