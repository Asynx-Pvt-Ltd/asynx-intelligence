'use client';

import { useAuth } from '@clerk/nextjs';
import { AnimatePresence, motion } from 'framer-motion';
import {
	Check,
	Database,
	FileText,
	FolderKanban,
	Loader2,
	Search,
	ShieldCheck,
	X,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { getDocumentFormatLabel } from '@/src/features/documents/lib/documentUtils';
import {
	getDepartments,
	getVaultDocuments,
} from '@/src/features/documents/lib/ragClient';
import type {
	Department,
	OrgDocument,
} from '@/src/features/documents/types/documentTypes';
import { useSlowLoadingHint } from '@/src/hooks/useSlowLoadingHint';
import { cn } from '@/src/lib/utils';
import {
	DEFAULT_CHAT_CONTEXT_SCOPE,
	useChatThreadStore,
} from '@/src/stores/chat/chatThreadStore';

interface ContextScopePickerProps {
	scopeKey: string;
	disabled?: boolean;
	className?: string;
}

export default function ContextScopePicker({
	scopeKey,
	disabled = false,
	className,
}: ContextScopePickerProps) {
	const { isLoaded, isSignedIn, orgId } = useAuth();
	const [open, setOpen] = useState(false);
	const [isLoading, setIsLoading] = useState(false);
	const [loadError, setLoadError] = useState<string | null>(null);
	const [departments, setDepartments] = useState<Department[]>([]);
	const [documents, setDocuments] = useState<OrgDocument[]>([]);
	const [docQuery, setDocQuery] = useState('');
	const containerRef = useRef<HTMLDivElement>(null);

	const scope = useChatThreadStore(
		(s) => s.contextScopes[scopeKey] ?? DEFAULT_CHAT_CONTEXT_SCOPE,
	);
	const setContextScope = useChatThreadStore((s) => s.setContextScope);
	const clearContextScope = useChatThreadStore((s) => s.clearContextScope);

	const isColdStarting = useSlowLoadingHint(
		isLoading && departments.length === 0 && documents.length === 0,
		2000,
	);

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

	useEffect(() => {
		if (!open || !isLoaded || !isSignedIn || !orgId) return;

		let cancelled = false;

		void (async () => {
			setIsLoading(true);
			setLoadError(null);
			try {
				const [depts, docsRes] = await Promise.all([
					getDepartments(),
					getVaultDocuments({ scope_type: 'vault' }),
				]);
				if (cancelled) return;
				setDepartments(depts);
				setDocuments(docsRes.documents);
			} catch (err) {
				if (cancelled) return;
				setLoadError(
					err instanceof Error
						? err.message
						: 'Unable to load vault context.',
				);
			} finally {
				if (!cancelled) setIsLoading(false);
			}
		})();

		return () => {
			cancelled = true;
		};
	}, [open, isLoaded, isSignedIn, orgId]);

	const toggleDepartment = (deptId: string) => {
		setContextScope(scopeKey, (prev) => {
			const exists = prev.departmentIds.includes(deptId);
			return {
				...prev,
				departmentIds: exists
					? prev.departmentIds.filter((id) => id !== deptId)
					: [...prev.departmentIds, deptId],
			};
		});
	};

	const toggleDocument = (docId: string) => {
		setContextScope(scopeKey, (prev) => {
			const exists = prev.documentIds.includes(docId);
			return {
				...prev,
				documentIds: exists
					? prev.documentIds.filter((id) => id !== docId)
					: [...prev.documentIds, docId],
			};
		});
	};

	const toggleStrictGrounding = () => {
		setContextScope(scopeKey, (prev) => ({
			...prev,
			strictGrounding: !prev.strictGrounding,
		}));
	};

	const filteredDocs = useMemo(() => {
		const q = docQuery.trim().toLowerCase();
		if (!q) return documents;
		return documents.filter(
			(doc) =>
				doc.file_name.toLowerCase().includes(q) ||
				(doc.department_name ?? '').toLowerCase().includes(q),
		);
	}, [documents, docQuery]);

	const deptCount = scope.departmentIds.length;
	const docCount = scope.documentIds.length;
	const isActive = deptCount > 0 || docCount > 0 || scope.strictGrounding;

	const summaryLabel = useMemo(() => {
		const parts: string[] = [];
		if (deptCount === 1) {
			const matched = departments.find((d) => d.id === scope.departmentIds[0]);
			parts.push(matched ? matched.name : '1 dept');
		} else if (deptCount > 1) {
			parts.push(`${deptCount} depts`);
		}
		if (docCount > 0) {
			parts.push(`${docCount} doc${docCount === 1 ? '' : 's'}`);
		}
		if (scope.strictGrounding) {
			parts.push(parts.length > 0 ? 'Strict' : 'Strict Grounding');
		}
		return parts.join(' · ');
	}, [deptCount, docCount, scope.strictGrounding, scope.departmentIds, departments]);

	return (
		<div ref={containerRef} className={cn('relative inline-flex', className)}>
			<button
				type="button"
				disabled={disabled}
				onClick={() => setOpen((prev) => !prev)}
				aria-label="Select knowledge vault context and grounding mode"
				aria-expanded={open}
				aria-haspopup="dialog"
				title={
					isActive
						? `Scoped: ${summaryLabel}`
						: 'Scope answer to departments, vault docs & strict grounding'
				}
				className={cn(
					'inline-flex h-8 items-center gap-1.5 rounded-lg cursor-pointer transition-colors duration-150',
					'disabled:cursor-not-allowed disabled:opacity-45',
					isActive
						? 'border border-primary/25 bg-primary-subtle px-2.5 text-[11.5px] font-medium text-primary hover:bg-primary-subtle/80'
						: 'w-8 justify-center text-muted-foreground hover:bg-muted hover:text-foreground',
				)}
			>
				{scope.strictGrounding ? (
					<ShieldCheck className="h-3.5 w-3.5 shrink-0" />
				) : (
					<Database className="h-3.5 w-3.5 shrink-0" />
				)}
				{isActive && (
					<span className="max-w-[150px] truncate">{summaryLabel}</span>
				)}
			</button>

			<AnimatePresence>
				{open && (
					<motion.div
						role="dialog"
						aria-label="Knowledge Context Scope"
						initial={{ opacity: 0, y: 6, scale: 0.97 }}
						animate={{ opacity: 1, y: 0, scale: 1 }}
						exit={{ opacity: 0, y: 4, scale: 0.97 }}
						transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
						className={cn(
							'absolute bottom-10 left-0 z-50 w-[320px] sm:w-[356px]',
							'rounded-2xl border border-border bg-popover text-popover-foreground shadow-xl overflow-hidden',
						)}
					>
						<div className="flex items-center justify-between gap-2 border-b border-border/60 px-4 py-3">
							<div className="min-w-0">
								<h3 className="text-[13px] font-semibold text-foreground">
									Knowledge Scope
								</h3>
								<p className="text-[11px] text-muted-foreground">
									Target departments or specific vault documents
								</p>
							</div>
							<div className="flex items-center gap-1 shrink-0">
								{isActive && (
									<button
										type="button"
										onClick={() => clearContextScope(scopeKey)}
										className="rounded-md px-2 py-1 text-[11px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
									>
										Reset
									</button>
								)}
								<button
									type="button"
									onClick={() => setOpen(false)}
									aria-label="Close context scope picker"
									className="flex h-6 w-6 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
								>
									<X className="h-3.5 w-3.5" />
								</button>
							</div>
						</div>

						{/* Strict Grounding toggle */}
						<div className="border-b border-border/60 px-4 py-3 bg-card/45">
							<button
								type="button"
								role="switch"
								aria-checked={scope.strictGrounding}
								onClick={toggleStrictGrounding}
								className="flex w-full items-center justify-between gap-3 text-left cursor-pointer"
							>
								<div className="min-w-0">
									<div className="flex items-center gap-1.5">
										<ShieldCheck
											className={cn(
												'h-3.5 w-3.5 shrink-0',
												scope.strictGrounding
													? 'text-primary'
													: 'text-muted-foreground',
											)}
										/>
										<span className="text-[12.5px] font-medium text-foreground">
											Strict Grounding
										</span>
									</div>
									<p className="mt-0.5 text-[11px] text-muted-foreground">
										Answer only from verified org docs
									</p>
								</div>
								<span
									className={cn(
										'relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors',
										scope.strictGrounding ? 'bg-primary' : 'bg-muted',
									)}
								>
									<span
										className={cn(
											'inline-block h-3.5 w-3.5 transform rounded-full bg-background shadow-xs transition-transform',
											scope.strictGrounding
												? 'translate-x-4.5'
												: 'translate-x-1',
										)}
									/>
								</span>
							</button>
						</div>

						<div className="max-h-[300px] overflow-y-auto p-3 space-y-3.5 scrollbar-thin">
							{isLoading &&
							departments.length === 0 &&
							documents.length === 0 ? (
								<div className="flex flex-col items-center justify-center gap-2 py-6 text-[12px] text-muted-foreground">
									<Loader2 className="h-4 w-4 animate-spin text-primary" />
									<span>
										{isColdStarting
											? 'Waking AI workspace…'
											: 'Loading vault context…'}
									</span>
								</div>
							) : loadError ? (
								<p className="px-1 py-2 text-[12px] text-destructive">
									{loadError}
								</p>
							) : (
								<>
									{/* Departments */}
									{departments.length > 0 && (
										<div className="space-y-1.5">
											<p className="px-1 text-[10.5px] font-semibold uppercase tracking-wider text-muted-foreground/70">
												Departments
											</p>
											<div className="flex flex-wrap gap-1.5">
												{departments.map((dept) => {
													const selected = scope.departmentIds.includes(
														dept.id,
													);
													return (
														<button
															key={dept.id}
															type="button"
															onClick={() => toggleDepartment(dept.id)}
															className={cn(
																'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11.5px] font-medium cursor-pointer transition-colors',
																selected
																	? 'bg-primary text-primary-foreground'
																	: 'border border-border/70 bg-card text-foreground/85 hover:border-primary/40',
															)}
														>
															<FolderKanban className="h-3 w-3 shrink-0" />
															<span className="max-w-[140px] truncate">
																{dept.name}
															</span>
														</button>
													);
												})}
											</div>
										</div>
									)}

									{/* Vault Documents */}
									<div className="space-y-2">
										<div className="flex items-center justify-between px-1">
											<p className="text-[10.5px] font-semibold uppercase tracking-wider text-muted-foreground/70">
												Vault Documents
											</p>
											{docCount > 0 && (
												<span className="text-[10.5px] font-medium text-primary">
													{docCount} selected
												</span>
											)}
										</div>

										{documents.length > 0 ? (
											<>
												<div className="relative">
													<Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3 w-3 text-muted-foreground/60" />
													<input
														type="search"
														value={docQuery}
														onChange={(e) => setDocQuery(e.target.value)}
														placeholder="Filter vault files…"
														aria-label="Filter vault documents"
														className="h-7.5 w-full rounded-lg border border-border/70 bg-background pl-7.5 pr-2.5 text-[12px] text-foreground placeholder:text-muted-foreground/55 outline-none focus:border-primary/45"
													/>
												</div>

												<div className="space-y-1">
													{filteredDocs.length > 0 ? (
														filteredDocs.map((doc) => {
															const selected = scope.documentIds.includes(
																doc.id,
															);
															return (
																<button
																	key={doc.id}
																	type="button"
																	onClick={() => toggleDocument(doc.id)}
																	className={cn(
																		'flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left cursor-pointer transition-colors',
																		selected
																			? 'bg-primary-subtle text-foreground'
																			: 'hover:bg-muted/70 text-foreground/90',
																	)}
																>
																	<div className="flex items-center gap-2 min-w-0 flex-1">
																		<FileText className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
																		<div className="min-w-0 flex-1">
																			<p className="truncate text-[12px] font-medium">
																				{doc.file_name}
																			</p>
																			<p className="truncate text-[10.5px] text-muted-foreground">
																				{getDocumentFormatLabel(doc.file_name)}
																				{doc.department_name
																					? ` · ${doc.department_name}`
																					: ''}
																			</p>
																		</div>
																	</div>
																	<span
																		className={cn(
																			'flex h-4 w-4 shrink-0 items-center justify-center rounded border',
																			selected
																				? 'border-primary bg-primary text-primary-foreground'
																				: 'border-border/80 bg-background',
																		)}
																	>
																		{selected && (
																			<Check className="h-2.5 w-2.5" />
																		)}
																	</span>
																</button>
															);
														})
													) : (
														<p className="px-1 py-2 text-[11.5px] text-muted-foreground">
															No matching vault documents.
														</p>
													)}
												</div>
											</>
										) : (
											<div className="rounded-xl border border-dashed border-border/70 px-3 py-4 text-center space-y-1.5">
												<p className="text-[11.5px] text-muted-foreground">
													No vault documents indexed yet.
												</p>
												<Link
													href="/documents"
													onClick={() => setOpen(false)}
													className="inline-block text-[11.5px] font-medium text-primary hover:underline"
												>
													Open Documents Vault →
												</Link>
											</div>
										)}
									</div>
								</>
							)}
						</div>
					</motion.div>
				)}
			</AnimatePresence>
		</div>
	);
}
