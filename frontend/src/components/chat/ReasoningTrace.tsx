'use client';

import { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { cn } from '@/src/lib/utils';

interface ReasoningTraceProps {
	content: string;
	isStreamingReasoning?: boolean;
	durationMs?: number;
}

/**
 * Minimal hairline-guided disclosure for model reasoning traces without boxy card chrome.
 */
export default function ReasoningTrace({
	content,
	isStreamingReasoning = false,
	durationMs,
}: ReasoningTraceProps) {
	const [manualOpen, setManualOpen] = useState<boolean | null>(null);
	const [autoOpened, setAutoOpened] = useState(isStreamingReasoning);

	if (isStreamingReasoning && !autoOpened) {
		setAutoOpened(true);
	}

	const isOpen = manualOpen ?? autoOpened;

	const trimmed = content.trim();
	if (!trimmed && !isStreamingReasoning) {
		return null;
	}

	const durationLabel =
		durationMs && durationMs >= 100
			? ` · ${(durationMs / 1000).toFixed(1)}s`
			: '';

	const label = isStreamingReasoning
		? 'Reasoning…'
		: `Thought process${durationLabel}`;

	return (
		<div className="py-0.5">
			<button
				type="button"
				onClick={() => setManualOpen(!(manualOpen ?? autoOpened))}
				aria-expanded={isOpen}
				className={cn(
					'inline-flex items-center gap-2 rounded-lg px-2 py-1 -ml-2 text-left cursor-pointer',
					'text-[12px] font-medium text-muted-foreground hover:text-foreground',
					'hover:bg-muted/50 transition-colors duration-150',
				)}
			>
				<span className="flex items-center gap-2 min-w-0">
					{isStreamingReasoning ? (
						<span className="relative flex h-2 w-2 shrink-0">
							<span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-60" />
							<span className="relative inline-flex h-2 w-2 rounded-full bg-primary" />
						</span>
					) : (
						<span className="h-1.5 w-1.5 rounded-full bg-muted-foreground/45 shrink-0" />
					)}
					<span className="truncate tabular-nums">{label}</span>
				</span>

				<ChevronRight
					className={cn(
						'h-3.5 w-3.5 shrink-0 text-muted-foreground/60 transition-transform duration-150',
						isOpen && 'rotate-90',
					)}
				/>
			</button>

			<AnimatePresence initial={false}>
				{isOpen && (
					<motion.div
						initial={{ height: 0, opacity: 0 }}
						animate={{ height: 'auto', opacity: 1 }}
						exit={{ height: 0, opacity: 0 }}
						transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
						className="overflow-hidden mt-1.5 ml-1 border-l border-border/80 pl-3.5"
					>
						<div className="max-h-72 overflow-y-auto py-1 text-[12.5px] leading-relaxed text-muted-foreground/90 whitespace-pre-wrap scrollbar-thin">
							{trimmed || 'Preparing reasoning trace…'}
						</div>
					</motion.div>
				)}
			</AnimatePresence>
		</div>
	);
}
