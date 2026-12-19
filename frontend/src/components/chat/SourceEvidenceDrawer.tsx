'use client';

import { AnimatePresence, motion } from 'framer-motion';
import {
	ArrowUpRight,
	BookOpen,
	FileText,
	FolderKanban,
	Quote,
	ShieldCheck,
	X,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect } from 'react';
import type { ChatSource } from '@/src/features/chat/types/chatTypes';
import { cn } from '@/src/lib/utils';

interface SourceEvidenceDrawerProps {
	open: boolean;
	onClose: () => void;
	sources: ChatSource[];
	activeIndex: number | null;
	onSelectIndex: (index: number) => void;
}

export default function SourceEvidenceDrawer({
	open,
	onClose,
	sources,
	activeIndex,
	onSelectIndex,
}: SourceEvidenceDrawerProps) {
	useEffect(() => {
		if (!open) return;
		const handleKeyDown = (e: KeyboardEvent) => {
			if (e.key === 'Escape') {
				onClose();
			}
		};
		window.addEventListener('keydown', handleKeyDown);
		return () => window.removeEventListener('keydown', handleKeyDown);
	}, [open, onClose]);

	const activeSource =
		sources.find((s) => s.index === activeIndex) ?? sources[0] ?? null;

	return (
		<AnimatePresence>
			{open && (
				<div className="fixed inset-0 z-50 flex justify-end">
					<motion.div
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						exit={{ opacity: 0 }}
						transition={{ duration: 0.16 }}
						onClick={onClose}
						className="fixed inset-0 bg-black/30 backdrop-blur-[1px]"
						aria-hidden="true"
					/>

					<motion.aside
						role="dialog"
						aria-modal="true"
						aria-label="Source citation evidence"
						initial={{ x: '100%' }}
						animate={{ x: 0 }}
						exit={{ x: '100%' }}
						transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
						className={cn(
							'relative z-10 flex h-full w-full max-w-[440px] flex-col',
							'border-l border-border bg-background shadow-2xl',
						)}
					>
						{/* Header */}
						<div className="flex items-center justify-between gap-3 border-b border-border/70 px-5 py-4 shrink-0">
							<div className="flex items-center gap-2.5 min-w-0">
								<span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary-subtle text-primary">
									<ShieldCheck className="h-4 w-4" />
								</span>
								<div className="min-w-0">
									<h2 className="text-[14px] font-semibold text-foreground truncate">
										Verified Source Evidence
									</h2>
									<p className="text-[11.5px] text-muted-foreground">
										{sources.length} page-verified citation
										{sources.length === 1 ? '' : 's'}
									</p>
								</div>
							</div>

							<button
								type="button"
								onClick={onClose}
								aria-label="Close evidence drawer"
								className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
							>
								<X className="h-4 w-4" />
							</button>
						</div>

						{/* Citation index tabs */}
						{sources.length > 1 && (
							<div className="flex items-center gap-1.5 overflow-x-auto border-b border-border/60 px-5 py-2.5 shrink-0 scrollbar-thin">
								{sources.map((src) => {
									const isSelected = activeSource?.index === src.index;
									return (
										<button
											key={`${src.document_id}-${src.index}`}
											type="button"
											onClick={() => onSelectIndex(src.index)}
											className={cn(
												'inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11.5px] font-medium cursor-pointer transition-colors',
												isSelected
													? 'bg-primary text-primary-foreground'
													: 'border border-border/70 bg-card text-muted-foreground hover:text-foreground',
											)}
										>
											<span className="font-mono">[{src.index}]</span>
											<span className="max-w-[110px] truncate">
												{src.file_name}
											</span>
										</button>
									);
								})}
							</div>
						)}

						{/* Body */}
						<div className="flex-1 overflow-y-auto px-5 py-5 space-y-5 scrollbar-thin">
							{activeSource ? (
								<div className="rounded-2xl border border-primary/25 bg-card p-4 shadow-xs space-y-3.5">
									<div className="flex items-start justify-between gap-2">
										<div className="flex items-start gap-2.5 min-w-0">
											<span className="inline-flex h-6 min-w-6 shrink-0 items-center justify-center rounded-md bg-primary-subtle px-1.5 font-mono text-[11.5px] font-semibold text-primary">
												[{activeSource.index}]
											</span>
											<div className="min-w-0">
												<p className="text-[13.5px] font-semibold text-foreground break-words">
													{activeSource.file_name}
												</p>
												<div className="mt-1 flex flex-wrap items-center gap-1.5">
													{typeof activeSource.page_number === 'number' && (
														<span className="inline-flex items-center gap-1 rounded-md border border-border/70 bg-muted/60 px-1.5 py-0.5 text-[11px] font-medium text-foreground/85">
															<BookOpen className="h-3 w-3 text-primary" />
															<span>Page {activeSource.page_number}</span>
														</span>
													)}
													{activeSource.department_name && (
														<span className="inline-flex items-center gap-1 rounded-md border border-border/70 bg-muted/60 px-1.5 py-0.5 text-[11px] text-muted-foreground">
															<FolderKanban className="h-3 w-3" />
															<span>{activeSource.department_name}</span>
														</span>
													)}
												</div>
											</div>
										</div>
									</div>

									{activeSource.section_heading && (
										<div className="rounded-lg bg-muted/50 px-3 py-1.5 text-[12px] font-medium text-foreground/90">
											Section: {activeSource.section_heading}
										</div>
									)}

									<div className="space-y-1.5">
										<div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/75">
											<Quote className="h-3 w-3 text-primary" />
											<span>Indexed Excerpt</span>
										</div>
										<div className="rounded-xl border border-border/70 bg-background/80 p-3.5 text-[13px] leading-relaxed text-foreground/90 whitespace-pre-wrap">
											{activeSource.excerpt}
										</div>
									</div>
								</div>
							) : null}

							{sources.length > 1 && (
								<div className="space-y-2">
									<p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/70">
										All Citations in This Reply
									</p>
									<div className="space-y-1.5">
										{sources.map((src) => {
											const isSelected = activeSource?.index === src.index;
											return (
												<button
													key={`list-${src.document_id}-${src.index}`}
													type="button"
													onClick={() => onSelectIndex(src.index)}
													className={cn(
														'flex w-full items-start gap-2.5 rounded-xl border p-3 text-left cursor-pointer transition-colors',
														isSelected
															? 'border-primary/40 bg-primary-subtle/40'
															: 'border-border/60 bg-card/50 hover:bg-card',
													)}
												>
													<FileText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
													<div className="min-w-0 flex-1">
														<div className="flex items-center justify-between gap-2">
															<span className="truncate text-[12.5px] font-medium text-foreground">
																[{src.index}] {src.file_name}
															</span>
															{typeof src.page_number === 'number' && (
																<span className="shrink-0 font-mono text-[11px] text-muted-foreground">
																	p.{src.page_number}
																</span>
															)}
														</div>
														<p className="mt-0.5 line-clamp-2 text-[11.5px] text-muted-foreground">
															{src.excerpt}
														</p>
													</div>
												</button>
											);
										})}
									</div>
								</div>
							)}
						</div>

						{/* Footer */}
						<div className="border-t border-border/70 px-5 py-3 flex items-center justify-between text-[12px] shrink-0">
							<span className="text-muted-foreground">
								Tenant-isolated PGVector retrieval
							</span>
							<Link
								href={
									activeSource
										? `/documents?q=${encodeURIComponent(activeSource.file_name)}`
										: '/documents'
								}
								onClick={onClose}
								className="inline-flex items-center gap-1 font-medium text-primary hover:underline underline-offset-2"
							>
								<span>View in Vault</span>
								<ArrowUpRight className="h-3.5 w-3.5" />
							</Link>
						</div>
					</motion.aside>
				</div>
			)}
		</AnimatePresence>
	);
}
