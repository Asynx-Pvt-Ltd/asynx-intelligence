'use client';

import { useMemo } from 'react';
import { useExternalStoreRuntime } from '@assistant-ui/react';
import type {
	AppendMessage,
	ExternalStoreAdapter,
	ThreadMessageLike,
} from '@assistant-ui/react';
import type { UploadingFile } from '@/src/features/documents/types/documentTypes';
import type { ChatModel } from '../../types/chatModels';
import type { ChatSubmitPayload, Message } from '../../types/chatTypes';

interface UseAsynxRuntimeProps {
	messages: Message[];
	setMessages: React.Dispatch<React.SetStateAction<Message[]>>;
	isLoading: boolean;
	sendMessage: (payload: ChatSubmitPayload) => Promise<void>;
	stopStreaming: () => void;
	selectedModel: ChatModel;
	files: UploadingFile[];
}

function convertMessage(msg: Message, idx: number): ThreadMessageLike {
	return {
		id: msg.id || `asynx-${idx}`,
		role: msg.role === 'system' ? 'system' : msg.role,
		content: msg.content ?? '',
	};
}

/**
 * Adapts the chat message store and streaming controls into an `@assistant-ui/react` external runtime.
 */
export function useAsynxRuntime({
	messages,
	setMessages,
	isLoading,
	sendMessage,
	stopStreaming,
	selectedModel,
	files,
}: UseAsynxRuntimeProps) {
	const adapter = useMemo<ExternalStoreAdapter<Message>>(
		() => ({
			messages,
			setMessages: (msgs) => setMessages([...(msgs as Message[])]),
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

				await sendMessage({ prompt: text, files, model: selectedModel });
			},
			onCancel: async () => {
				stopStreaming();
			},
		}),
		[
			messages,
			setMessages,
			isLoading,
			sendMessage,
			files,
			selectedModel,
			stopStreaming,
		],
	);

	return useExternalStoreRuntime(adapter);
}
