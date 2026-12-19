'use client';

import { motion } from 'framer-motion';
import {
	CopyCheck,
	FileText,
	Loader2,
	Lock,
	MessageSquarePlus,
	Trash2,
	Users,
} from 'lucide-react';
import { formatFileSize, getDocumentFormatLabel } from '@/src/features/documents/lib/documentUtils';
import type {
	Department,
	OrgDocument,
} from '@/src/features/documents/types/documentTypes';
import { cn } from '@/src/lib/utils';

export interface VaultDocumentRowProps {
	doc: OrgDocument;
	departments: Department[];
	isAdmin: boolean;
	isUpdating: boolean;
	isDeleting: boolean;
	isStartingChat: boolean;
	onDepartmentChange: (departmentId: string) => void;
	onToggleVisibility: () => void;
	onAskInChat: () => void;
	onDelete: () => void;
}

export function VaultDocumentRow({
	doc,
	departments,
	isAdmin,
	isUpdating,
	isDeleting,
	isStartingChat,
	onDepartmentChange,
	onToggleVisibility,
	onAskInChat,
	onDelete,
}: VaultDocumentRowProps) {
	const formatLabel = getDocumentFormatLabel(doc.file_name);
	const normalizedStatus = doc.status?.toLowerCase() ?? 'indexed';
	const isFailed =
		normalizedStatus === 'failed' || normalizedStatus === 'error';
	const isProcessing =
		normalizedStatus === 'processing' || normalizedStatus === 'indexing';
	const chunks = doc.chunk_count ?? doc.num_chunks;

	return (
		<motion.div
			layout
			initial={{ opacity: 0, y: 4 }}
			animate={{ opacity: 1, y: 0 }}
			exit={{ opacity: 0, y: -4 }}
			transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
			className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between hover:bg-card/80 transition-colors"
		>
			<div className="flex items-start gap-3 min-w-0 flex-1">
				<div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border/60 bg-background/80 mt-0.5">
					<FileText className="h-4 w-4 text-muted-foreground" />
				</div>

				<div className="min-w-0 flex-1 space-y-1">
					<div className="flex flex-wrap items-center gap-2 min-w-0">
						<p className="truncate text-[13.5px] font-medium text-foreground max-w-full sm:max-w-[340px]">
							{doc.file_name}
						</p>
						<span className="inline-flex items-center rounded-md border border-border/70 bg-muted/70 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-muted-foreground">
							{formatLabel}
						</span>
						{doc.duplicate && (
							<span className="inline-flex items-center gap-1 rounded-md border border-amber-500/30 bg-amber-500/10 px-1.5 py-0.5 text-[10.5px] font-medium text-amber-600 dark:text-amber-400">
								<CopyCheck className="h-3 w-3" />
								<span>Duplicate</span>
							</span>
						)}
					</div>

					<div className="flex flex-wrap items-center gap-2 text-[11.5px] text-muted-foreground/85">
						<span className="inline-flex items-center gap-1.5">
							<span
								className={cn(
									'h-1.5 w-1.5 rounded-full',
									isFailed
										? 'bg-destructive'
										: isProcessing
											? 'bg-primary animate-pulse'
											: 'bg-emerald-500',
								)}
							/>
							<span className="capitalize">{doc.status || 'indexed'}</span>
						</span>

						{typeof doc.file_size === 'number' && doc.file_size > 0 && (
							<>
								<span className="text-muted-foreground/35">·</span>
								<span>{formatFileSize(doc.file_size)}</span>
							</>
						)}

						{typeof doc.page_count === 'number' && doc.page_count > 0 && (
							<>
								<span className="text-muted-foreground/35">·</span>
								<span className="tabular-nums">
									{doc.page_count} page{doc.page_count === 1 ? '' : 's'}
								</span>
							</>
						)}

						{typeof chunks === 'number' && chunks > 0 && (
							<>
								<span className="text-muted-foreground/35">·</span>
								<span className="tabular-nums">
									{chunks} chunk{chunks === 1 ? '' : 's'}
								</span>
							</>
						)}
					</div>
				</div>
			</div>

			<div className="flex flex-wrap items-center gap-2 shrink-0 pl-12 sm:pl-0">
				<select
					value={doc.department_id ?? ''}
					onChange={(e) => onDepartmentChange(e.target.value)}
					disabled={isUpdating || isDeleting}
					aria-label={`Department for ${doc.file_name}`}
					className="h-7.5 max-w-[160px] rounded-lg border border-border/70 bg-background/80 px-2 text-[11.5px] text-foreground outline-none focus:border-primary/50 disabled:opacity-50"
				>
					<option value="">Unassigned</option>
					{departments.map((dept) => (
						<option key={dept.id} value={dept.id}>
							{dept.name}
						</option>
					))}
				</select>

				<button
					type="button"
					onClick={isAdmin ? onToggleVisibility : undefined}
					disabled={!isAdmin || isUpdating || isDeleting}
					title={
						isAdmin
							? 'Click to toggle document visibility'
							: 'Visibility controlled by org admin'
					}
					className={cn(
						'inline-flex h-7.5 items-center gap-1 rounded-lg border px-2 text-[11px] font-medium transition-colors',
						doc.visibility === 'admins_only'
							? 'border-amber-500/35 bg-amber-500/10 text-amber-700 dark:text-amber-300'
							: 'border-border/70 bg-background/80 text-muted-foreground',
						isAdmin && 'cursor-pointer hover:border-primary/40',
					)}
				>
					{doc.visibility === 'admins_only' ? (
						<>
							<Lock className="h-3 w-3 shrink-0" />
							<span>Admins only</span>
						</>
					) : (
						<>
							<Users className="h-3 w-3 shrink-0" />
							<span>All members</span>
						</>
					)}
				</button>

				<motion.button
					type="button"
					whileTap={{ scale: 0.97 }}
					onClick={onAskInChat}
					disabled={isStartingChat || isDeleting || isFailed}
					className={cn(
						'inline-flex h-7.5 items-center gap-1.5 rounded-lg px-2.5 cursor-pointer',
						'border border-border/70 bg-background text-[12px] font-medium text-foreground',
						'hover:border-primary/40 hover:text-primary transition-colors duration-150',
						'disabled:pointer-events-none disabled:opacity-50',
					)}
				>
					{isStartingChat ? (
						<Loader2 className="h-3 w-3 animate-spin" />
					) : (
						<MessageSquarePlus className="h-3 w-3" />
					)}
					<span>Ask in chat</span>
				</motion.button>

				<button
					type="button"
					onClick={onDelete}
					disabled={isDeleting}
					aria-label={`Delete ${doc.file_name}`}
					className={cn(
						'flex h-7.5 w-7.5 items-center justify-center rounded-lg cursor-pointer',
						'text-muted-foreground/60 hover:bg-destructive/10 hover:text-destructive',
						'transition-colors duration-150 disabled:opacity-45',
					)}
				>
					{isDeleting ? (
						<Loader2 className="h-3.5 w-3.5 animate-spin" />
					) : (
						<Trash2 className="h-3.5 w-3.5" />
					)}
				</button>
			</div>
		</motion.div>
	);
}
