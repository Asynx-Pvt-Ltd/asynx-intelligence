'use client';

import { useEffect, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { cn } from '@/src/lib/utils';

interface ReasoningTraceProps {
	content: string;
	isStreamingReasoning?: boolean;
	durationMs?: number;
}

/**
 * Collapsible Claude-grade disclosure block for model reasoning traces.
 */
export default function ReasoningTrace({
	content,
	isStreamingReasoning = false,
	durationMs,
}: ReasoningTraceProps) {
	const [isOpen, setIsOpen] = useState(isStreamingReasoning);

	useEffect(() => {
		if (isStreamingReasoning) {
			setIsOpen(true);
		}
	}, [isStreamingReasoning]);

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
		<div className="rounded-xl border border-border/80 bg-card/60 overflow-hidden">
			<button
				type="button"
				onClick={() => setIsOpen((v) => !v)}
				aria-expanded={isOpen}
				className={cn(
					'flex w-full items-center justify-between gap-2 px-3.5 py-2 text-left cursor-pointer',
					'text-[12px] font-medium text-muted-foreground hover:text-foreground',
					'hover:bg-muted/40 transition-colors duration-150',
				)}
			>
				<span className="flex items-center gap-2 min-w-0">
					{isStreamingReasoning ? (
						<span className="relative flex h-2 w-2 shrink-0">
							<span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-60" />
							<span className="relative inline-flex h-2 w-2 rounded-full bg-primary" />
						</span>
					) : (
						<span className="h-1.5 w-1.5 rounded-full bg-muted-foreground/50 shrink-0" />
					)}
					<span className="truncate tabular-nums">{label}</span>
				</span>

				<ChevronRight
					className={cn(
						'h-3.5 w-3.5 shrink-0 text-muted-foreground/70 transition-transform duration-150',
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
						className="overflow-hidden border-t border-border/70"
					>
						<div className="max-h-72 overflow-y-auto px-3.5 py-3 text-[12.5px] leading-relaxed text-muted-foreground whitespace-pre-wrap scrollbar-thin">
							{trimmed || 'Preparing reasoning trace…'}
						</div>
					</motion.div>
				)}
			</AnimatePresence>
		</div>
	);
}
