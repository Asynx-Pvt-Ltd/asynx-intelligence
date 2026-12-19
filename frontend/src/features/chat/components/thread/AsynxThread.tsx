'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { ArrowDown } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { cn } from '@/src/lib/utils';
import type { Dispatch, SetStateAction } from 'react';
import type { ChatModel } from '@/src/features/chat/types/chatModels';
import type {
	ChatSource,
	Message,
} from '@/src/features/chat/types/chatTypes';
import { CustodyAdvisoryBar } from '@/src/components/chat/CustodyNotice';
import SourceEvidenceDrawer from '@/src/components/chat/SourceEvidenceDrawer';
import { selectScopedFiles } from '@/src/features/documents/lib/documentUtils';
import { useUploadStore } from '@/src/stores/document/uploadStore';
import UserMessage from './UserMessage';
import AssistantMessage from './AssistantMessage';
import AsynxComposer from './AsynxComposer';

interface AsynxThreadProps {
	messages: Message[];
	isLoading: boolean;
	streamingMessageId: string | null;
	selectedModel: ChatModel;
	onModelChange: Dispatch<SetStateAction<ChatModel>> | ((m: ChatModel) => void);
	onStopStreaming?: () => void;
	onEditMessage?: (messageId: string, content: string) => void;
	onRetryMessage?: (targetAssistantId: string) => void;
	conversationId: string;
	disabled?: boolean;
}

export default function AsynxThread({
	messages,
	isLoading,
	streamingMessageId,
	selectedModel,
	onModelChange,
	onStopStreaming,
	onEditMessage,
	onRetryMessage,
	conversationId,
	disabled = false,
}: AsynxThreadProps) {
	const viewportRef = useRef<HTMLDivElement>(null);
	const bottomRef = useRef<HTMLDivElement>(null);
	const isNearBottomRef = useRef(true);
	const [showScrollBtn, setShowScrollBtn] = useState(false);
	const [evidenceState, setEvidenceState] = useState<{
		sources: ChatSource[];
		activeIndex: number;
	} | null>(null);
	const allFiles = useUploadStore((s) => s.files);
	const hasPendingAttachments = useMemo(
		() => selectScopedFiles(allFiles, conversationId).length > 0,
		[allFiles, conversationId],
	);

	const lastMessage = messages[messages.length - 1];
	const streamTick = `${messages.length}-${lastMessage?.content?.length ?? 0}-${lastMessage?.reasoning_content?.length ?? 0}-${lastMessage?.error ?? ''}`;
	const canMutate = !isLoading && !disabled;

	let latestAssistantIndex = -1;
	for (let i = messages.length - 1; i >= 0; i -= 1) {
		if (messages[i]?.role === 'assistant') {
			latestAssistantIndex = i;
			break;
		}
	}

	const [prevConversationId, setPrevConversationId] = useState(conversationId);
	if (prevConversationId !== conversationId) {
		setPrevConversationId(conversationId);
		setShowScrollBtn(false);
		setEvidenceState(null);
	}

	useEffect(() => {
		isNearBottomRef.current = true;
	}, [conversationId]);

	useEffect(() => {
		if (isNearBottomRef.current) {
			bottomRef.current?.scrollIntoView({ behavior: 'auto', block: 'end' });
		}
	}, [streamTick, isLoading]);

	const handleScroll = () => {
		const el = viewportRef.current;
		if (!el) return;
		const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
		const nearBottom = distanceFromBottom < 120;
		isNearBottomRef.current = nearBottom;
		const nextShow = !nearBottom && messages.length > 0;
		setShowScrollBtn((prev) => (prev === nextShow ? prev : nextShow));
	};

	const scrollToBottom = () => {
		isNearBottomRef.current = true;
		bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
		setShowScrollBtn(false);
	};

	return (
		<div className="relative flex h-full flex-col bg-chat-screen">
			{/* Message viewport */}
			<div
				ref={viewportRef}
				onScroll={handleScroll}
				className="flex-1 overflow-y-auto scrollbar-thin"
			>
				<div className="mx-auto w-full max-w-3xl px-4 sm:px-6 py-8 pb-10">
					{messages.map((msg, idx) => {
						if (msg.role === 'system') return null;

						if (msg.role === 'user') {
							return (
								<UserMessage
									key={msg.clientKey ?? (msg.id || `user-${idx}`)}
									content={msg.content ?? ''}
									attachedFiles={msg.attached_files}
									canEdit={canMutate && Boolean(onEditMessage)}
									onEdit={
										onEditMessage
											? (nextContent) => onEditMessage(msg.id, nextContent)
											: undefined
									}
								/>
							);
						}

						const isStreaming = streamingMessageId
							? msg.id === streamingMessageId
							: isLoading &&
								idx === messages.length - 1 &&
								msg.role === 'assistant';

						return (
							<AssistantMessage
								key={msg.clientKey ?? (msg.id || `assistant-${idx}`)}
								content={msg.content ?? ''}
								reasoningContent={msg.reasoning_content}
								reasoningDurationMs={msg.reasoning_duration_ms}
								modelName={msg.model_name}
								activeModel={selectedModel}
								usage={msg.usage}
								sources={msg.sources}
								onSelectSource={(src) => {
									if (msg.sources && msg.sources.length > 0) {
										setEvidenceState({
											sources: msg.sources,
											activeIndex: src.index,
										});
									}
								}}
								error={msg.error}
								errorCode={msg.errorCode}
								isStreaming={isStreaming}
								isLatestAssistant={idx === latestAssistantIndex}
								onRetry={
									onRetryMessage ? () => onRetryMessage(msg.id) : undefined
								}
								canRetry={canMutate}
							/>
						);
					})}
					<div ref={bottomRef} className="h-2" />
				</div>
			</div>

			{/* Scroll to bottom */}
			<AnimatePresence>
				{showScrollBtn && (
					<motion.div
						initial={{ opacity: 0, y: 6, scale: 0.92 }}
						animate={{ opacity: 1, y: 0, scale: 1 }}
						exit={{ opacity: 0, y: 6, scale: 0.92 }}
						transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
						className="absolute bottom-28 right-5 sm:right-8 z-20"
					>
						<button
							type="button"
							onClick={scrollToBottom}
							aria-label="Scroll to bottom"
							className={cn(
								'flex h-8 w-8 items-center justify-center rounded-full cursor-pointer',
								'bg-card/95 border border-border/70 shadow-md',
								'text-muted-foreground hover:text-foreground hover:border-primary/40',
								'transition-colors duration-150',
							)}
						>
							<ArrowDown className="h-3.5 w-3.5" />
						</button>
					</motion.div>
				)}
			</AnimatePresence>

			{/* Composer */}
			<div
				className={cn(
					'sticky bottom-0 z-10',
					'bg-gradient-to-t from-chat-screen via-chat-screen/95 to-transparent',
					'px-4 sm:px-6 pb-4 pt-3',
				)}
			>
				<div className="mx-auto max-w-3xl space-y-2">
					{hasPendingAttachments && (
						<CustodyAdvisoryBar modelId={selectedModel} compact />
					)}
					<AsynxComposer
						selectedModel={selectedModel}
						onModelChange={onModelChange}
						onStopStreaming={onStopStreaming}
						conversationId={conversationId}
						disabled={disabled}
						isLoading={isLoading}
					/>
				</div>
			</div>

			<SourceEvidenceDrawer
				open={evidenceState !== null}
				onClose={() => setEvidenceState(null)}
				sources={evidenceState?.sources ?? []}
				activeIndex={evidenceState?.activeIndex ?? null}
				onSelectIndex={(idx) =>
					setEvidenceState((prev) =>
						prev ? { ...prev, activeIndex: idx } : null,
					)
				}
			/>
		</div>
	);
}
