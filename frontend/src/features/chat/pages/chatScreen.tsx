'use client';

import { AssistantRuntimeProvider } from '@assistant-ui/react';
import { useEffect, useMemo, useRef } from 'react';
import { selectScopedFiles } from '@/src/features/documents/lib/documentUtils';
import { useUploadStore } from '@/src/stores/document/uploadStore';
import { useChatScreenRefs } from '../hooks/chatScreen/useChatScreenRefs';
import { useChatMessages } from '../hooks/chatScreen/useChatMessages';
import { useChatHydration } from '../hooks/chatScreen/useChatHydration';
import { useChatModelSync } from '../hooks/chatScreen/useChatModelSync';
import { usePendingPromptInit } from '../hooks/chatScreen/usePendingPromptInit';
import { useAsynxRuntime } from '../hooks/chatScreen/useAsynxRuntime';
import type { ChatModel } from '../types/chatModels';
import { ChatSkeleton } from '../components/chatArea/ChatSkeleton';
import AsynxThread from '../components/thread/AsynxThread';

export default function ChatScreen({
	chatId,
	model,
}: {
	chatId: string;
	model: ChatModel;
}) {
	const { streamRunIdRef, messagesRef, initializedRef } = useChatScreenRefs();

	const {
		messages,
		setMessages,
		sendMessage,
		stopStreaming,
		isLoading,
		streamingIndex,
	} = useChatMessages({ chatId, streamRunIdRef, messagesRef });

	const { isHydrating } = useChatHydration({ chatId, setMessages });

	const { selectedModel, handleModelChange } = useChatModelSync({ model });

	const allFiles = useUploadStore((s) => s.files);
	const scopedFiles = useMemo(
		() => selectScopedFiles(allFiles, chatId),
		[allFiles, chatId],
	);

	const prevChatIdRef = useRef(chatId);
	useEffect(() => {
		if (prevChatIdRef.current === chatId) return;
		prevChatIdRef.current = chatId;
		initializedRef.current = false;
		streamRunIdRef.current += 1;
		stopStreaming();
		setMessages([]);
	}, [chatId, initializedRef, streamRunIdRef, stopStreaming, setMessages]);

	usePendingPromptInit({
		chatId,
		isHydrating,
		selectedModel,
		sendMessage,
		initializedRef,
	});

	const runtime = useAsynxRuntime({
		messages,
		setMessages,
		isLoading,
		sendMessage,
		stopStreaming,
		selectedModel,
		files: scopedFiles,
	});

	useEffect(() => {
		messagesRef.current = messages;
	}, [messages, messagesRef]);

	if (isHydrating) {
		return <ChatSkeleton />;
	}

	return (
		<AssistantRuntimeProvider runtime={runtime}>
			<AsynxThread
				messages={messages}
				isLoading={isLoading}
				streamingIndex={streamingIndex}
				selectedModel={selectedModel}
				onModelChange={handleModelChange}
				onStopStreaming={stopStreaming}
				conversationId={chatId}
				disabled={isHydrating}
			/>
		</AssistantRuntimeProvider>
	);
}
