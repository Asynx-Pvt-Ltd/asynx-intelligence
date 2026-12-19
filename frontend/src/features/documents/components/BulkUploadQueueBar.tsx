'use client';

import { AnimatePresence, motion } from 'framer-motion';
import {
	AlertCircle,
	CheckCircle2,
	ChevronDown,
	ChevronUp,
	CopyCheck,
	Loader2,
	Pause,
	Play,
	RotateCcw,
	X,
} from 'lucide-react';
import { useState } from 'react';
import { formatFileSize } from '@/src/features/documents/lib/documentUtils';
import type { BulkUploadQueueItem } from '@/src/features/documents/types/documentTypes';
import { cn } from '@/src/lib/utils';

interface BulkUploadQueueBarProps {
	items: BulkUploadQueueItem[];
	isPaused: boolean;
	onPause: () => void;
	onResume: () => void;
	onRetryFailed: () => void;
	onClearFinished: () => void;
	onRemoveItem: (id: string) => void;
}

export default function BulkUploadQueueBar({
	items,
	isPaused,
	onPause,
	onResume,
	onRetryFailed,
	onClearFinished,
	onRemoveItem,
}: BulkUploadQueueBarProps) {
	const [expanded, setExpanded] = useState(true);

	if (items.length === 0) return null;

	const total = items.length;
	const uploadingCount = items.filter((i) => i.status === 'uploading').length;
	const queuedCount = items.filter((i) => i.status === 'queued').length;
	const uploadedCount = items.filter((i) => i.status === 'uploaded').length;
	const duplicateCount = items.filter((i) => i.status === 'duplicate').length;
	const failedCount = items.filter((i) => i.status === 'error').length;
	const completedCount = uploadedCount + duplicateCount;
	const hasPending = uploadingCount > 0 || queuedCount > 0;

	const aggregateProgress =
		total === 0
			? 0
			: Math.round(
					items.reduce((acc, item) => {
						if (item.status === 'uploaded' || item.status === 'duplicate') {
							return acc + 100;
						}
						if (item.status === 'uploading') {
							return acc + item.progress;
						}
						return acc;
					}, 0) / total,
				);

	return (
		<motion.div
			initial={{ opacity: 0, y: 6 }}
			animate={{ opacity: 1, y: 0 }}
			className="rounded-2xl border border-border/80 bg-card/90 shadow-xs overflow-hidden"
		>
			<div className="px-4 py-3 space-y-2.5">
				<div className="flex flex-wrap items-center justify-between gap-2">
					<div className="flex items-center gap-2.5 min-w-0">
						{uploadingCount > 0 && !isPaused ? (
							<Loader2 className="h-4 w-4 animate-spin text-primary shrink-0" />
						) : failedCount > 0 && !hasPending ? (
							<AlertCircle className="h-4 w-4 text-destructive shrink-0" />
						) : (
							<CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
						)}
						<div className="min-w-0">
							<p className="text-[12.5px] font-semibold text-foreground truncate">
								{hasPending
									? isPaused
										? `Upload paused · ${queuedCount} queued`
										: `Processing · ${completedCount} of ${total}`
									: `Done · ${uploadedCount} added`}
							</p>
							<p className="text-[11px] text-muted-foreground">
								{[
									uploadingCount > 0 ? `${uploadingCount} active` : null,
									queuedCount > 0 ? `${queuedCount} queued` : null,
									duplicateCount > 0
										? `${duplicateCount} duplicate${duplicateCount > 1 ? 's' : ''} skipped`
										: null,
									failedCount > 0 ? `${failedCount} failed` : null,
								]
									.filter(Boolean)
									.join(' · ') || 'All files processed'}
							</p>
						</div>
					</div>

					<div className="flex items-center gap-1.5 shrink-0">
						{hasPending &&
							(isPaused ? (
								<button
									type="button"
									onClick={onResume}
									className="inline-flex h-7 items-center gap-1 rounded-lg border border-border bg-background px-2.5 text-[11.5px] font-medium text-foreground hover:bg-muted cursor-pointer"
								>
									<Play className="h-3 w-3" />
									<span>Resume</span>
								</button>
							) : (
								<button
									type="button"
									onClick={onPause}
									className="inline-flex h-7 items-center gap-1 rounded-lg border border-border bg-background px-2.5 text-[11.5px] font-medium text-foreground hover:bg-muted cursor-pointer"
								>
									<Pause className="h-3 w-3" />
									<span>Pause</span>
								</button>
							))}

						{failedCount > 0 && (
							<button
								type="button"
								onClick={onRetryFailed}
								className="inline-flex h-7 items-center gap-1 rounded-lg border border-destructive/30 bg-destructive/10 px-2.5 text-[11.5px] font-medium text-destructive hover:bg-destructive/15 cursor-pointer"
							>
								<RotateCcw className="h-3 w-3" />
								<span>Retry failed ({failedCount})</span>
							</button>
						)}

						{(completedCount > 0 || failedCount > 0) && (
							<button
								type="button"
								onClick={onClearFinished}
								className="inline-flex h-7 items-center rounded-lg px-2 text-[11.5px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
							>
								{hasPending ? 'Clear done' : 'Dismiss'}
							</button>
						)}

						<button
							type="button"
							onClick={() => setExpanded((prev) => !prev)}
							aria-label={expanded ? 'Collapse queue details' : 'Expand queue details'}
							className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
						>
							{expanded ? (
								<ChevronUp className="h-3.5 w-3.5" />
							) : (
								<ChevronDown className="h-3.5 w-3.5" />
							)}
						</button>
					</div>
				</div>

				<div className="h-1.5 w-full overflow-hidden rounded-full bg-border/60">
					<motion.div
						className={cn(
							'h-full rounded-full transition-colors',
							failedCount > 0 && !hasPending ? 'bg-amber-500' : 'bg-primary',
						)}
						initial={{ width: 0 }}
						animate={{ width: `${aggregateProgress}%` }}
						transition={{ duration: 0.25 }}
					/>
				</div>
			</div>

			<AnimatePresence>
				{expanded && (
					<motion.div
						initial={{ opacity: 0, height: 0 }}
						animate={{ opacity: 1, height: 'auto' }}
						exit={{ opacity: 0, height: 0 }}
						transition={{ duration: 0.16 }}
						className="max-h-56 overflow-y-auto border-t border-border/60 divide-y divide-border/50 scrollbar-thin"
					>
						{items.map((item) => (
							<div
								key={item.id}
								className="flex items-center justify-between gap-3 px-4 py-2 text-[12px]"
							>
								<div className="min-w-0 flex-1">
									<div className="flex items-center gap-2 min-w-0">
										<span className="truncate font-medium text-foreground">
											{item.fileName}
										</span>
										<span className="shrink-0 text-[10.5px] text-muted-foreground/75">
											{formatFileSize(item.fileSize)}
										</span>
									</div>

									{item.status === 'uploading' && (
										<div className="mt-1 h-1 w-full max-w-xs overflow-hidden rounded-full bg-border/50">
											<div
												className="h-full bg-primary transition-all duration-150"
												style={{ width: `${item.progress}%` }}
											/>
										</div>
									)}

									{item.status === 'duplicate' && (
										<p className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-amber-600 dark:text-amber-400">
											<CopyCheck className="h-3 w-3 shrink-0" />
											<span>
												{item.error ?? 'Skipped duplicate file'}
											</span>
										</p>
									)}

									{item.status === 'error' && item.error && (
										<p className="mt-0.5 truncate text-[11px] text-destructive">
											{item.error}
										</p>
									)}
								</div>

								<div className="flex items-center gap-2 shrink-0">
									<span
										className={cn(
											'text-[11px] font-medium tabular-nums',
											item.status === 'uploaded' &&
												'text-emerald-600 dark:text-emerald-400',
											item.status === 'duplicate' &&
												'text-amber-600 dark:text-amber-400',
											item.status === 'uploading' && 'text-primary',
											item.status === 'queued' && 'text-muted-foreground',
											item.status === 'error' && 'text-destructive',
										)}
									>
										{item.status === 'uploading'
											? `${item.progress}%`
											: item.status === 'uploaded'
												? 'Indexed'
												: item.status === 'duplicate'
													? 'Duplicate'
													: item.status === 'queued'
														? 'Queued'
														: 'Failed'}
									</span>

									{item.status !== 'uploading' && (
										<button
											type="button"
											onClick={() => onRemoveItem(item.id)}
											aria-label={`Remove ${item.fileName} from queue`}
											className="flex h-5 w-5 items-center justify-center rounded text-muted-foreground/60 hover:bg-muted hover:text-foreground cursor-pointer"
										>
											<X className="h-3 w-3" />
										</button>
									)}
								</div>
							</div>
						))}
					</motion.div>
				)}
			</AnimatePresence>
		</motion.div>
	);
}
