import { useRef } from 'react';
import type { Message } from '../../types/chatTypes';

/**
 * Allocates stable mutable refs shared across chat lifecycle hooks.
 */
export const useChatScreenRefs = () => {
	const initializedRef = useRef(false);
	const streamRunIdRef = useRef(0);
	const messagesRef = useRef<Message[]>([]);

	return {
		initializedRef,
		streamRunIdRef,
		messagesRef,
	};
};
