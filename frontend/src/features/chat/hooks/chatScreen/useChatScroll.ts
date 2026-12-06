import { useCallback } from 'react';

interface UseChatScrollProps {
	bottomRef: React.RefObject<HTMLDivElement | null>;
}

/** Provides a smooth scroll-to-bottom helper bound to the thread bottom sentinel ref. */
export const useChatScroll = ({ bottomRef }: UseChatScrollProps) => {
	const scrollToBottom = useCallback(
		(behavior: ScrollBehavior = 'smooth') => {
			bottomRef.current?.scrollIntoView({ behavior });
		},
		[bottomRef],
	);

	return {
		scrollToBottom,
	};
};
