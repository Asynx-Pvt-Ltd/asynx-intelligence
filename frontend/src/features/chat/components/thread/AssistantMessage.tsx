'use client';

import {
	Check,
	Copy,
	Download,
	FileText,
	RotateCcw,
	ShieldCheck,
} from 'lucide-react';
import { useMemo, type MouseEvent } from 'react';
import MarkdownRenderer from '@/src/components/chat/MarkdownRenderer';
import ReasoningTrace from '@/src/components/chat/ReasoningTrace';
import ThinkingIndicator from '@/src/components/chat/ThinkingIndicator';
import Logo from '@/src/components/ui/logo';
import { getChatModelMeta } from '@/src/constants/chat/chatModels.constants';
import type { ChatModel } from '@/src/features/chat/types/chatModels';
import type {
	ChatSource,
	MessageUsage,
} from '@/src/features/chat/types/chatTypes';
import { useCopyToClipboard } from '@/src/hooks/useCopyToClipboard';
import { useOrgAiAvailability } from '@/src/hooks/useOrgAiAvailability';
import { cn } from '@/src/lib/utils';
import QuotaBanner, { isQuotaErrorCode } from './QuotaBanner';

interface AssistantMessageProps {
	content: string;
	reasoningContent?: string;
	reasoningDurationMs?: number;
	modelName?: string;
	activeModel?: ChatModel;
	usage?: MessageUsage;
	sources?: ChatSource[];
	onSelectSource?: (source: ChatSource) => void;
	error?: string;
	errorCode?: string;
	isStreaming?: boolean;
	isLatestAssistant?: boolean;
	onRetry?: () => void;
	canRetry?: boolean;
}

const FALLBACK_ERROR_DETAIL =
	'The model provider did not return a complete response. Check your connection or switch models and try again.';

function linkifySourceCitations(
	content: string,
	sources?: ChatSource[],
): string {
	if (!sources || sources.length === 0 || !content) return content;
	const validIndices = new Set(sources.map((s) => s.index));

	const codeSegments = content.split(/(```[\s\S]*?```|`[^`]*`)/g);
	return codeSegments
		.map((segment, idx) => {
			if (idx % 2 === 1) return segment;
			return segment.replace(/\[(\d+)\](?!\(|:)/g, (match, numStr: string) => {
				const num = Number(numStr);
				if (!validIndices.has(num)) return match;
				return `[[${num}]](#source-${num})`;
			});
		})
		.join('');
}

function downloadBriefMarkdown({
	content,
	sources,
	modelLabel,
}: {
	content: string;
	sources?: ChatSource[];
	modelLabel: string | null;
}) {
	const dateIso = new Date().toISOString().slice(0, 10);
	const lines: string[] = [
		'# Keystone Intelligence Brief',
		'',
		`- **Generated:** ${new Date().toLocaleString()}`,
		...(modelLabel ? [`- **Model:** ${modelLabel}`] : []),
		'',
		'---',
		'',
		content.trim(),
	];

	if (sources && sources.length > 0) {
		lines.push('', '---', '', '## Verified Sources', '');
		for (const src of sources) {
			const metaParts = [
				typeof src.page_number === 'number' ? `Page ${src.page_number}` : null,
				src.department_name || null,
				src.section_heading ? `Section: ${src.section_heading}` : null,
			].filter(Boolean);
			lines.push(
				`### [${src.index}] ${src.file_name}${metaParts.length ? ` (${metaParts.join(' · ')})` : ''}`,
				'',
				`> ${src.excerpt.replace(/\r?\n/g, '\n> ')}`,
				'',
			);
		}
	}

	const blob = new Blob([lines.join('\n')], {
		type: 'text/markdown;charset=utf-8',
	});
	const url = URL.createObjectURL(blob);
	const anchor = document.createElement('a');
	anchor.href = url;
	anchor.download = `keystone-brief-${dateIso}.md`;
	document.body.appendChild(anchor);
	anchor.click();
	document.body.removeChild(anchor);
	URL.revokeObjectURL(url);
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
	activeModel,
	usage,
	sources,
	onSelectSource,
	error,
	errorCode,
	isStreaming = false,
	isLatestAssistant = false,
	onRetry,
	canRetry = true,
}: AssistantMessageProps) {
	const { config } = useOrgAiAvailability();
	const showContent = content.trim().length > 0;
	const hasReasoning = Boolean(
		reasoningContent && reasoningContent.trim().length > 0,
	);
	const hasPartialOutput = showContent || hasReasoning;
	const isStreamingReasoning = isStreaming && hasReasoning && !showContent;
	const modelLabel = modelName ? getChatModelMeta(modelName, config).label : null;
	const activeModelMeta = activeModel ? getChatModelMeta(activeModel, config) : null;
	const isModelChanged = Boolean(
		activeModel && modelName && activeModel !== modelName,
	);
	const retryLabel =
		isModelChanged && activeModelMeta
			? `Retry with ${activeModelMeta.label}`
			: 'Retry';

	const showError = Boolean(error && !isStreaming);
	const errorDetail = error?.trim() || FALLBACK_ERROR_DETAIL;
	const isQuotaError = isQuotaErrorCode(errorCode);
	const hasProvenance = Boolean(modelLabel || usage?.total_tokens);
	const hasSources = Boolean(sources && sources.length > 0);

	const renderedContent = useMemo(
		() => linkifySourceCitations(content, sources),
		[content, sources],
	);

	const handleMarkdownClick = (event: MouseEvent<HTMLDivElement>) => {
		if (!sources || sources.length === 0 || !onSelectSource) return;
		const anchor = (event.target as HTMLElement | null)?.closest('a');
		if (!anchor) return;
		const href = anchor.getAttribute('href');
		if (!href?.startsWith('#source-')) return;
		event.preventDefault();
		const targetIndex = Number(href.slice('#source-'.length));
		const matched = sources.find((s) => s.index === targetIndex);
		if (matched) {
			onSelectSource(matched);
		}
	};

	return (
		<div className="flex gap-3.5 py-5 group/msg animate-fade-up">
			<div className="shrink-0 pt-0.5">
				<div className="flex h-6 w-6 items-center justify-center text-primary">
					<Logo className="w-4 h-4" />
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
					<div onClick={handleMarkdownClick}>
						<MarkdownRenderer
							content={renderedContent}
							isStreaming={isStreaming}
						/>
					</div>
				) : (
					isStreaming && !hasReasoning && <ThinkingIndicator />
				)}

				{/* Grounded citation pills */}
				{!isStreaming && hasSources && sources && (
					<div className="pt-1 space-y-2">
						<div className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground/85">
							<ShieldCheck className="h-3.5 w-3.5 text-primary shrink-0" />
							<span>
								{sources.length} source{sources.length === 1 ? '' : 's'} ·
								Page-verified
							</span>
						</div>

						<div className="flex flex-wrap gap-1.5">
							{sources.map((src) => (
								<button
									key={`${src.document_id}-${src.index}`}
									type="button"
									onClick={() => onSelectSource?.(src)}
									title={
										src.section_heading
											? `${src.file_name} — ${src.section_heading}`
											: src.file_name
									}
									className={cn(
										'inline-flex items-center gap-1.5 rounded-lg border border-border/70 bg-card/80 px-2.5 py-1',
										'text-[11.5px] font-medium text-foreground/90 cursor-pointer',
										'hover:border-primary/45 hover:bg-primary-subtle/50 hover:text-primary transition-colors',
									)}
								>
									<span className="font-mono text-[10.5px] font-semibold text-primary">
										{src.index}
									</span>
									<FileText className="h-3 w-3 text-muted-foreground shrink-0" />
									<span className="max-w-[180px] truncate">
										{src.file_name}
									</span>
									{typeof src.page_number === 'number' && (
										<span className="text-muted-foreground/80 tabular-nums">
											· p.{src.page_number}
										</span>
									)}
								</button>
							))}
						</div>
					</div>
				)}

				{showError &&
					(isQuotaError ? (
						<QuotaBanner
							message={errorDetail}
							onRetry={onRetry}
							canRetry={canRetry}
							retryLabel={retryLabel}
						/>
					) : (
						<div
							role="alert"
							className="rounded-xl border border-destructive/25 bg-destructive/[0.04] px-3.5 py-3"
						>
							<div className="flex flex-col gap-2.5 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
								<div className="min-w-0 space-y-0.5">
									<p className="text-[13px] font-medium text-foreground">
										{hasPartialOutput
											? 'Response interrupted'
											: 'Unable to complete response'}
									</p>
									<p className="text-[12.5px] leading-relaxed text-muted-foreground">
										{errorDetail}
									</p>
								</div>

								{onRetry && (
									<button
										type="button"
										onClick={onRetry}
										disabled={!canRetry}
										className={cn(
											'inline-flex h-7 shrink-0 items-center gap-1.5 self-start rounded-md px-2.5 cursor-pointer',
											'border border-border bg-card text-[12px] font-medium text-foreground shadow-xs',
											'hover:bg-muted transition-colors duration-150',
											'disabled:cursor-not-allowed disabled:opacity-50',
										)}
									>
										<RotateCcw className="h-3.5 w-3.5" />
										<span>{retryLabel}</span>
									</button>
								)}
							</div>
						</div>
					))}

				{!isStreaming && (showContent || (hasReasoning && !showError)) && (
					<div
						className={cn(
							'flex flex-wrap items-center gap-1.5 -ml-1.5 pt-0.5 transition-opacity duration-150',
							isLatestAssistant
								? 'opacity-75 group-hover/msg:opacity-100 group-focus-within/msg:opacity-100'
								: 'opacity-80 sm:opacity-0 sm:group-hover/msg:opacity-100 sm:group-focus-within/msg:opacity-100',
						)}
					>
						{showContent && <CopyButton text={content} />}

						{showContent && (
							<button
								type="button"
								onClick={() =>
									downloadBriefMarkdown({ content, sources, modelLabel })
								}
								aria-label="Export brief as Markdown"
								className={cn(
									'inline-flex h-7 items-center gap-1.5 rounded-md px-2 cursor-pointer',
									'text-[11.5px] text-muted-foreground transition-colors duration-150',
									'hover:bg-muted hover:text-foreground',
								)}
							>
								<Download className="h-3.5 w-3.5" />
								<span>Export Brief</span>
							</button>
						)}

						{onRetry && (
							<button
								type="button"
								onClick={onRetry}
								disabled={!canRetry}
								aria-label={retryLabel}
								className={cn(
									'inline-flex h-7 items-center gap-1.5 rounded-md px-2 cursor-pointer',
									'text-[11.5px] text-muted-foreground transition-colors duration-150',
									'hover:bg-muted hover:text-foreground',
									'disabled:cursor-not-allowed disabled:opacity-45',
								)}
							>
								<RotateCcw className="h-3.5 w-3.5" />
								<span>{retryLabel}</span>
							</button>
						)}

						{hasProvenance && (
							<>
								<span
									className="mx-0.5 h-3 w-px bg-border"
									aria-hidden="true"
								/>
								<span className="inline-flex items-center gap-1.5 font-mono text-[11px] tabular-nums text-muted-foreground/75">
									{modelLabel && <span>{modelLabel}</span>}
									{usage?.total_tokens ? (
										<span className="text-muted-foreground/60">
											· {usage.total_tokens.toLocaleString()} tokens
										</span>
									) : null}
								</span>
							</>
						)}
					</div>
				)}
			</div>
		</div>
	);
}
