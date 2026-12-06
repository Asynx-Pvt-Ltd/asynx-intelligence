'use client';

import { Copy, Check } from 'lucide-react';
import { useCopyToClipboard } from '@/src/hooks/useCopyToClipboard';
import { cn } from '@/src/lib/utils';
import { getChatModelMeta } from '@/src/constants/chat/chatModels.constants';
import Logo from '@/src/components/ui/logo';
import MarkdownRenderer from '@/src/components/chat/MarkdownRenderer';
import ThinkingIndicator from '@/src/components/chat/ThinkingIndicator';
import ReasoningTrace from '@/src/components/chat/ReasoningTrace';
import type { MessageUsage } from '@/src/features/chat/types/chatTypes';

interface AssistantMessageProps {
	content: string;
	reasoningContent?: string;
	reasoningDurationMs?: number;
	modelName?: string;
	usage?: MessageUsage;
	isStreaming?: boolean;
}

function CopyButton({ text }: { text: string }) {
	const { copied, copy } = useCopyToClipboard(1500);

	return (
		<button
			type="button"
			onClick={() => void copy(text)}
			aria-label={copied ? 'Copied' : 'Copy response'}
			className={cn(
				'inline-flex h-7 items-center gap-1.5 rounded-md px-2 cursor-pointer',
				'text-[11.5px] text-muted-foreground transition-colors duration-150',
				'hover:bg-muted hover:text-foreground',
			)}
		>
			{copied ? (
				<>
					<Check className="h-3.5 w-3.5 text-primary" />
					<span>Copied</span>
				</>
			) : (
				<>
					<Copy className="h-3.5 w-3.5" />
					<span>Copy</span>
				</>
			)}
		</button>
	);
}

export default function AssistantMessage({
	content,
	reasoningContent,
	reasoningDurationMs,
	modelName,
	usage,
	isStreaming = false,
}: AssistantMessageProps) {
	const showContent = content.trim().length > 0;
	const hasReasoning = Boolean(reasoningContent && reasoningContent.trim().length > 0);
	const isStreamingReasoning = isStreaming && hasReasoning && !showContent;
	const modelLabel = modelName ? getChatModelMeta(modelName).label : null;

	return (
		<div className="flex gap-3.5 py-4 group/msg animate-fade-up">
			<div className="shrink-0 pt-0.5">
				<div className="flex h-7 w-7 items-center justify-center rounded-full border border-border bg-card text-primary shadow-xs">
					<Logo className="w-3.5 h-3.5" />
				</div>
			</div>

			<div className="flex-1 min-w-0 space-y-3">
				{hasReasoning && (
					<ReasoningTrace
						content={reasoningContent ?? ''}
						isStreamingReasoning={isStreamingReasoning}
						durationMs={reasoningDurationMs}
					/>
				)}

				{showContent ? (
					<MarkdownRenderer content={content} isStreaming={isStreaming} />
				) : (
					isStreaming && !hasReasoning && <ThinkingIndicator />
				)}

				{!isStreaming && showContent && (
					<div
						className={cn(
							'flex flex-wrap items-center gap-2 -ml-1.5 pt-0.5',
							'opacity-80 sm:opacity-0 sm:group-hover/msg:opacity-100 transition-opacity duration-150',
						)}
					>
						<CopyButton text={content} />

						{modelLabel && (
							<span className="font-mono text-[11px] text-muted-foreground/70">
								{modelLabel}
							</span>
						)}

						{usage?.total_tokens ? (
							<span className="font-mono text-[11px] text-muted-foreground/60">
								· {usage.total_tokens.toLocaleString()} tokens
							</span>
						) : null}
					</div>
				)}
			</div>
		</div>
	);
}
