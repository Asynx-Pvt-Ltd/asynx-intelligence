'use client';

import { AssistantRuntimeProvider } from '@assistant-ui/react';
import { AlertCircle, ArrowLeft, RotateCcw } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo } from 'react';
import { ChatSkeleton } from '@/src/features/chat/components/chatArea/ChatSkeleton';
import AsynxThread from '@/src/features/chat/components/thread/AsynxThread';
import { useAsynxRuntime } from '@/src/features/chat/hooks/chatScreen/useAsynxRuntime';
import { useChatHydration } from '@/src/features/chat/hooks/chatScreen/useChatHydration';
import { useChatMessages } from '@/src/features/chat/hooks/chatScreen/useChatMessages';
import { useChatModelSync } from '@/src/features/chat/hooks/chatScreen/useChatModelSync';
import { usePendingPromptInit } from '@/src/features/chat/hooks/chatScreen/usePendingPromptInit';
import type { ChatModel } from '@/src/features/chat/types/chatModels';
import { selectScopedFiles } from '@/src/features/documents/lib/documentUtils';
import { cn } from '@/src/lib/utils';
import { useChatThreadStore } from '@/src/stores/chat/chatThreadStore';
import { useUploadStore } from '@/src/stores/document/uploadStore';

export default function ChatScreen({
	chatId,
	model,
}: {
	chatId: string;
	model?: ChatModel;
}) {
	const router = useRouter();
	const {
		messages,
		sendMessage,
		stopStreaming,
		editMessage,
		retryMessage,
		isLoading,
		streamingMessageId,
	} = useChatMessages({ chatId });

	const { isHydrating, loadError, retryHydration } = useChatHydration({
		chatId,
	});

	const { selectedModel, handleModelChange } = useChatModelSync({ model });

	const allFiles = useUploadStore((s) => s.files);
	const scopedFiles = useMemo(
		() => selectScopedFiles(allFiles, chatId),
		[allFiles, chatId],
	);

	useEffect(() => {
		const store = useChatThreadStore.getState();
		store.setActiveChatId(chatId);
		store.acknowledgeThreadError(chatId);

		return () => {
			if (useChatThreadStore.getState().activeChatId === chatId) {
				useChatThreadStore.getState().setActiveChatId(null);
			}
		};
	}, [chatId]);

	usePendingPromptInit({
		chatId,
		isHydrating,
		selectedModel,
	});

	const runtime = useAsynxRuntime({
		isLoading,
		sendMessage,
		stopStreaming,
		selectedModel,
		files: scopedFiles,
	});

	if (isHydrating) {
		return <ChatSkeleton />;
	}

	if (loadError) {
		return (
			<div className="flex h-full items-center justify-center bg-chat-screen px-4">
				<div
					role="alert"
					className="w-full max-w-md rounded-2xl border border-border bg-card p-6 text-center shadow-xs space-y-4"
				>
					<div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl border border-destructive/25 bg-destructive/10 text-destructive">
						<AlertCircle className="h-5 w-5" />
					</div>
					<div className="space-y-1.5">
						<h2 className="text-[15px] font-semibold text-foreground">
							Unable to open conversation
						</h2>
						<p className="text-[13px] leading-relaxed text-muted-foreground">
							{loadError}
						</p>
					</div>
					<div className="flex flex-wrap items-center justify-center gap-2 pt-1">
						<button
							type="button"
							onClick={retryHydration}
							className={cn(
								'inline-flex h-8.5 items-center gap-1.5 rounded-lg px-3 cursor-pointer',
								'border border-border bg-background text-[12.5px] font-medium text-foreground',
								'hover:bg-muted transition-colors duration-150',
							)}
						>
							<RotateCcw className="h-3.5 w-3.5" />
							<span>Retry</span>
						</button>
						<button
							type="button"
							onClick={() => router.push('/workspace')}
							className={cn(
								'inline-flex h-8.5 items-center gap-1.5 rounded-lg px-3 cursor-pointer',
								'bg-primary text-[12.5px] font-medium text-primary-foreground',
								'hover:bg-primary/90 transition-colors duration-150',
							)}
						>
							<ArrowLeft className="h-3.5 w-3.5" />
							<span>New thread</span>
						</button>
					</div>
				</div>
			</div>
		);
	}

	return (
		<AssistantRuntimeProvider runtime={runtime}>
			<AsynxThread
				messages={messages}
				isLoading={isLoading}
				streamingMessageId={streamingMessageId}
				selectedModel={selectedModel}
				onModelChange={handleModelChange}
				onStopStreaming={stopStreaming}
				onEditMessage={(messageId, content) =>
					void editMessage(messageId, content, selectedModel)
				}
				onRetryMessage={(targetAssistantId) =>
					void retryMessage(selectedModel, targetAssistantId)
				}
				conversationId={chatId}
				disabled={isHydrating}
			/>
		</AssistantRuntimeProvider>
	);
}
