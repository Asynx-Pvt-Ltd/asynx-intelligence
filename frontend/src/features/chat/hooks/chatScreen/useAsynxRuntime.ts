'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useExternalStoreRuntime } from '@assistant-ui/react';
import type {
	AppendMessage,
	ExternalStoreAdapter,
	ThreadMessageLike,
} from '@assistant-ui/react';
import type { UploadingFile } from '@/src/features/documents/types/documentTypes';
import type { ChatModel } from '@/src/features/chat/types/chatModels';
import type { ChatSubmitPayload, Message } from '@/src/features/chat/types/chatTypes';

interface UseAsynxRuntimeProps {
	isLoading: boolean;
	sendMessage: (payload: ChatSubmitPayload) => Promise<void>;
	stopStreaming: () => void;
	selectedModel: ChatModel;
	files: UploadingFile[];
}

const EMPTY_ADAPTER_MESSAGES: Message[] = [];
const NOOP_SET_MESSAGES = () => undefined;

function convertMessage(msg: Message, idx: number): ThreadMessageLike {
	return {
		id: msg.id || `asynx-${idx}`,
		role: msg.role === 'system' ? 'system' : msg.role,
		content: msg.content ?? '',
	};
}

/**
 * Adapts composer controls (`onNew`, `onCancel`, `isRunning`) into an `@assistant-ui/react`
 * external runtime without re-syncing `messages` on every streamed token (which is rendered
 * directly from `useChatThreadStore` and otherwise causes nested update loops under fast streams).
 */
export function useAsynxRuntime({
	isLoading,
	sendMessage,
	stopStreaming,
	selectedModel,
	files,
}: UseAsynxRuntimeProps) {
	const latestContextRef = useRef({
		sendMessage,
		stopStreaming,
		selectedModel,
		files,
	});

	useEffect(() => {
		latestContextRef.current = {
			sendMessage,
			stopStreaming,
			selectedModel,
			files,
		};
	}, [sendMessage, stopStreaming, selectedModel, files]);

	const adapter = useMemo<ExternalStoreAdapter<Message>>(
		() => ({
			messages: EMPTY_ADAPTER_MESSAGES,
			setMessages: NOOP_SET_MESSAGES,
			isRunning: isLoading,
			convertMessage,
			onNew: async (appendMsg: AppendMessage) => {
				const text = appendMsg.content
					.filter(
						(p): p is Extract<typeof p, { type: 'text' }> =>
							p.type === 'text',
					)
					.map((p) => p.text)
					.join('\n');

				const {
					sendMessage: send,
					files: currentFiles,
					selectedModel: currentModel,
				} = latestContextRef.current;
				await send({ prompt: text, files: currentFiles, model: currentModel });
			},
			onCancel: async () => {
				latestContextRef.current.stopStreaming();
			},
		}),
		[isLoading],
	);

	return useExternalStoreRuntime(adapter);
}
