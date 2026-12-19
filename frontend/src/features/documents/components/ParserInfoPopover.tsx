'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Info, Layers, Sparkles, X, Zap } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { formatFileSize, MAX_PDF_LABEL } from '@/src/features/documents/lib/documentUtils';
import type {
	ParserStrategy,
	RagCapabilities,
} from '@/src/features/documents/types/documentTypes';
import { cn } from '@/src/lib/utils';

interface ParserInfoPopoverProps {
	capabilities: RagCapabilities | null;
	activeStrategy: ParserStrategy;
	isLoadingCapabilities?: boolean;
}

export default function ParserInfoPopover({
	capabilities,
	activeStrategy,
	isLoadingCapabilities = false,
}: ParserInfoPopoverProps) {
	const [open, setOpen] = useState(false);
	const containerRef = useRef<HTMLDivElement>(null);

	useEffect(() => {
		if (!open) return;

		const handlePointerDown = (event: MouseEvent) => {
			if (
				containerRef.current &&
				!containerRef.current.contains(event.target as Node | null)
			) {
				setOpen(false);
			}
		};

		const handleKeyDown = (event: KeyboardEvent) => {
			if (event.key === 'Escape') {
				setOpen(false);
			}
		};

		document.addEventListener('mousedown', handlePointerDown);
		document.addEventListener('keydown', handleKeyDown);
		return () => {
			document.removeEventListener('mousedown', handlePointerDown);
			document.removeEventListener('keydown', handleKeyDown);
		};
	}, [open]);

	const maxBytesLabel = capabilities?.max_upload_bytes
		? formatFileSize(capabilities.max_upload_bytes)
		: MAX_PDF_LABEL;

	return (
		<div ref={containerRef} className="relative">
			<button
				type="button"
				onClick={() => setOpen((prev) => !prev)}
				aria-label="Compare processing modes"
				aria-expanded={open}
				aria-haspopup="dialog"
				title="Compare processing modes"
				className={cn(
					'flex h-7 w-7 items-center justify-center rounded-lg border cursor-pointer transition-colors duration-150',
					open
						? 'border-primary/40 bg-primary-subtle text-primary'
						: 'border-border/60 bg-card/70 text-muted-foreground hover:text-foreground hover:border-border',
				)}
			>
				<Info className="h-3.5 w-3.5" />
			</button>

			<AnimatePresence>
				{open && (
					<motion.div
						role="dialog"
						aria-label="Processing Modes"
						initial={{ opacity: 0, y: 6, scale: 0.97 }}
						animate={{ opacity: 1, y: 0, scale: 1 }}
						exit={{ opacity: 0, y: 4, scale: 0.97 }}
						transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
						className={cn(
							'absolute right-0 top-9 z-40 w-[300px] sm:w-[330px]',
							'rounded-2xl border border-border bg-popover p-4 text-popover-foreground shadow-xl',
						)}
					>
						<div className="flex items-start justify-between gap-2 pb-2.5 border-b border-border/60">
							<div>
								<h3 className="text-[13px] font-semibold text-foreground">
									Processing Modes
								</h3>
								<p className="mt-0.5 text-[11.5px] text-muted-foreground">
									Choose speed or layout precision.
								</p>
							</div>
							<button
								type="button"
								onClick={() => setOpen(false)}
								aria-label="Close"
								className="flex h-6 w-6 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
							>
								<X className="h-3.5 w-3.5" />
							</button>
						</div>

						<div className="mt-3 space-y-2">
							<div
								className={cn(
									'rounded-xl border p-3 transition-colors',
									activeStrategy === 'speed'
										? 'border-primary/40 bg-primary-subtle/40'
										: 'border-border/60 bg-card/50',
								)}
							>
								<div className="flex items-center justify-between gap-2">
									<div className="flex items-center gap-1.5">
										<Zap className="h-3.5 w-3.5 text-amber-500 shrink-0" />
										<span className="text-[12.5px] font-semibold text-foreground">
											Speed
										</span>
									</div>
									{activeStrategy === 'speed' && (
										<span className="text-[10.5px] font-medium text-primary">
											Active
										</span>
									)}
								</div>
								<p className="mt-1 text-[11.5px] text-muted-foreground">
									Best for standard text files and bulk uploads.
								</p>
							</div>

							<div
								className={cn(
									'rounded-xl border p-3 transition-colors',
									activeStrategy === 'quality'
										? 'border-primary/40 bg-primary-subtle/40'
										: 'border-border/60 bg-card/50',
								)}
							>
								<div className="flex items-center justify-between gap-2">
									<div className="flex items-center gap-1.5">
										<Sparkles className="h-3.5 w-3.5 text-primary shrink-0" />
										<span className="text-[12.5px] font-semibold text-foreground">
											Quality
										</span>
									</div>
									{activeStrategy === 'quality' && (
										<span className="text-[10.5px] font-medium text-primary">
											Active
										</span>
									)}
								</div>
								<p className="mt-1 text-[11.5px] text-muted-foreground">
									Preserves tables, columns, spreadsheets, and slides.
								</p>
							</div>
						</div>

						<div className="mt-3 pt-2.5 border-t border-border/60 flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
							<div className="inline-flex items-center gap-1.5">
								{isLoadingCapabilities ? (
									<span>Checking status…</span>
								) : capabilities?.ocr_available ? (
									<>
										<CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
										<span className="text-foreground/85 font-medium">
											Scanned PDF support active
										</span>
									</>
								) : (
									<>
										<Layers className="h-3.5 w-3.5 text-muted-foreground/70 shrink-0" />
										<span>Digital text active</span>
									</>
								)}
							</div>
							<span className="text-[11px] text-muted-foreground/80">
								Up to {maxBytesLabel} per file
							</span>
						</div>
					</motion.div>
				)}
			</AnimatePresence>
		</div>
	);
}
