'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { FolderUp, Search, Upload } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import QuotaBanner, {
	isQuotaErrorCode,
} from '@/src/features/chat/components/thread/QuotaBanner';
import BulkUploadQueueBar from '@/src/features/documents/components/BulkUploadQueueBar';
import DepartmentRail from '@/src/features/documents/components/DepartmentRail';
import ParserInfoPopover from '@/src/features/documents/components/ParserInfoPopover';
import { VaultDocumentRow } from '@/src/features/documents/components/VaultDocumentRow';
import { VaultEmptyState } from '@/src/features/documents/components/VaultEmptyState';
import { VaultUploadSection } from '@/src/features/documents/components/VaultUploadSection';
import { useDocumentUpload } from '@/src/features/documents/hooks/useDocumentUpload';
import { useVaultDocuments } from '@/src/features/documents/hooks/useVaultDocuments';
import {
	formatFileSize,
	MAX_PDF_LABEL,
} from '@/src/features/documents/lib/documentUtils';
import type {
	DocumentVisibility,
	ParserStrategy,
} from '@/src/features/documents/types/documentTypes';
import { useOrgAiAvailability } from '@/src/hooks/useOrgAiAvailability';
import { useSlowLoadingHint } from '@/src/hooks/useSlowLoadingHint';
import { cn } from '@/src/lib/utils';

const STATUS_OPTIONS = [
	{ value: 'all', label: 'All statuses' },
	{ value: 'indexed', label: 'Indexed' },
	{ value: 'processing', label: 'Processing' },
	{ value: 'failed', label: 'Failed' },
] as const;

export default function DocumentsView() {
	const { isAdmin } = useOrgAiAvailability();

	const inputRef = useRef<HTMLInputElement>(null);
	const folderInputRef = useRef<HTMLInputElement>(null);

	const [parserStrategy, setParserStrategy] = useState<ParserStrategy>('speed');
	const [uploadVisibility, setUploadVisibility] =
		useState<DocumentVisibility>('all_members');
	const [quotaError, setQuotaError] = useState<{
		message: string;
		code?: string;
	} | null>(null);

	const {
		queueItems,
		isPaused,
		enqueueBulkUpload,
		pauseQueue,
		resumeQueue,
		retryFailed,
		clearFinished,
		removeQueueItem,
		resetQueue,
	} = useDocumentUpload();

	const {
		capabilities,
		isLoadingCapabilities,
		departments,
		selectedDepartmentId,
		setSelectedDepartmentId,
		uploadDepartmentId,
		setUploadDepartmentId,
		documents,
		totalDocuments,
		isLoadingDocs,
		loadError,
		searchQuery,
		setSearchQuery,
		debouncedQuery,
		statusFilter,
		setStatusFilter,
		isSeedingDemo,
		actionError,
		setActionError,
		isStartingChatId,
		deletingId,
		updatingId,
		hasActiveFilters,
		refreshVault,
		handleCreateDepartment,
		handleDepartmentChange,
		handleVisibilityToggle,
		handleDeleteDocument,
		handleSeedDemo,
		handleAskInChat,
	} = useVaultDocuments({ resetQueue });

	const isColdStarting = useSlowLoadingHint(
		isLoadingDocs && documents.length === 0,
		2000,
	);

	const handleEnqueueFiles = (fileList: FileList | File[]) => {
		setActionError(null);
		setQuotaError(null);
		enqueueBulkUpload({
			files: fileList,
			scopeType: 'vault',
			departmentId: uploadDepartmentId || selectedDepartmentId || null,
			visibility: uploadVisibility,
			parserStrategy,
			onItemUploaded: () => {
				refreshVault();
			},
			onQuotaError: (message, errorCode) => {
				setQuotaError({ message, code: errorCode });
			},
		});
	};

	const maxSizeLabel = useMemo(
		() =>
			capabilities?.max_upload_bytes
				? formatFileSize(capabilities.max_upload_bytes)
				: MAX_PDF_LABEL,
		[capabilities],
	);

	return (
		<div className="flex h-full flex-col overflow-y-auto bg-chat-screen scrollbar-thin">
			{/* Page header */}
			<div className="sticky top-0 z-20 border-b border-border/60 bg-background/85 backdrop-blur-md px-5 sm:px-8 py-3.5">
				<div className="mx-auto max-w-5xl flex flex-wrap items-center justify-between gap-3">
					<div className="flex items-baseline gap-2.5">
						<h1 className="text-[15px] font-semibold tracking-tight text-foreground">
							Documents Vault
						</h1>
						<span className="text-[12px] text-muted-foreground/75">
							Persistent organization knowledge base
						</span>
					</div>

					<div className="flex flex-wrap items-center gap-2">
						<div className="flex items-center gap-1.5">
							<div
								role="group"
								aria-label="Processing mode"
								className="inline-flex items-center rounded-lg border border-border/60 bg-card/70 p-0.5 text-[11.5px]"
							>
								{(['quality', 'speed'] as const).map((strategy) => {
									const active = parserStrategy === strategy;
									return (
										<button
											key={strategy}
											type="button"
											aria-pressed={active}
											title={
												strategy === 'quality'
													? 'Deep extraction for complex layouts & tables'
													: 'Fast processing for standard files'
											}
											onClick={() => setParserStrategy(strategy)}
											className={cn(
												'relative rounded-md px-2.5 py-1 font-medium capitalize transition-colors cursor-pointer',
												active
													? 'text-primary'
													: 'text-muted-foreground hover:text-foreground',
											)}
										>
											{active && (
												<motion.span
													layoutId="documents-parser-pill"
													transition={{
														type: 'spring',
														stiffness: 420,
														damping: 34,
													}}
													className="absolute inset-0 rounded-md bg-primary-subtle"
												/>
											)}
											<span className="relative z-10">{strategy}</span>
										</button>
									);
								})}
							</div>

							<ParserInfoPopover
								capabilities={capabilities}
								activeStrategy={parserStrategy}
								isLoadingCapabilities={isLoadingCapabilities}
							/>
						</div>

						<button
							type="button"
							onClick={() => folderInputRef.current?.click()}
							className={cn(
								'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 cursor-pointer',
								'border border-border/70 bg-card/80 text-[12.5px] font-medium text-foreground',
								'hover:bg-muted transition-colors duration-150',
							)}
						>
							<FolderUp className="h-3.5 w-3.5 text-muted-foreground" />
							<span className="hidden sm:inline">Upload folder</span>
						</button>

						<motion.button
							type="button"
							whileTap={{ scale: 0.97 }}
							onClick={() => inputRef.current?.click()}
							className={cn(
								'inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 cursor-pointer',
								'bg-primary text-primary-foreground text-[12.5px] font-medium',
								'hover:bg-primary/90 transition-colors duration-150',
							)}
						>
							<Upload className="h-3.5 w-3.5" />
							<span>Upload files</span>
						</motion.button>
					</div>
				</div>
			</div>

			<div className="mx-auto w-full max-w-5xl flex-1 px-5 sm:px-8 py-7 space-y-6">
				<VaultUploadSection
					departments={departments}
					uploadDepartmentId={uploadDepartmentId}
					onUploadDepartmentChange={setUploadDepartmentId}
					uploadVisibility={uploadVisibility}
					onUploadVisibilityChange={setUploadVisibility}
					isAdmin={isAdmin}
					maxSizeLabel={maxSizeLabel}
					inputRef={inputRef}
					folderInputRef={folderInputRef}
					onFilesSelected={handleEnqueueFiles}
				/>

				<BulkUploadQueueBar
					items={queueItems}
					isPaused={isPaused}
					onPause={pauseQueue}
					onResume={resumeQueue}
					onRetryFailed={retryFailed}
					onClearFinished={clearFinished}
					onRemoveItem={removeQueueItem}
				/>

				{quotaError && isQuotaErrorCode(quotaError.code) && (
					<QuotaBanner message={quotaError.message} />
				)}
				{(actionError || loadError) && (
					<div
						role="alert"
						className="rounded-xl border border-destructive/25 bg-destructive/5 px-4 py-2.5 text-[12.5px] text-destructive"
					>
						{actionError ?? loadError}
					</div>
				)}

				<div className="space-y-3 pt-1">
					<DepartmentRail
						departments={departments}
						selectedDepartmentId={selectedDepartmentId}
						onSelectDepartment={setSelectedDepartmentId}
						totalDocuments={
							selectedDepartmentId === null && !debouncedQuery
								? totalDocuments
								: undefined
						}
						isAdmin={isAdmin}
						onCreateDepartment={handleCreateDepartment}
					/>

					<div className="flex flex-wrap items-center gap-2.5">
						<div className="relative flex-1 min-w-[220px]">
							<Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground/65" />
							<input
								type="search"
								value={searchQuery}
								onChange={(e) => setSearchQuery(e.target.value)}
								placeholder="Search vault documents by filename…"
								aria-label="Search vault documents"
								className={cn(
									'h-9 w-full rounded-xl border border-border/70 bg-card/75 pl-9 pr-3 text-[13px]',
									'text-foreground placeholder:text-muted-foreground/60',
									'outline-none focus:border-primary/45 focus:ring-1 focus:ring-primary/25',
								)}
							/>
						</div>

						<select
							value={statusFilter}
							onChange={(e) => setStatusFilter(e.target.value)}
							aria-label="Filter by indexing status"
							className="h-9 rounded-xl border border-border/70 bg-card/75 px-3 text-[12.5px] text-foreground outline-none focus:border-primary/45"
						>
							{STATUS_OPTIONS.map((opt) => (
								<option key={opt.value} value={opt.value}>
									{opt.label}
								</option>
							))}
						</select>
					</div>
				</div>

				{isLoadingDocs && documents.length === 0 ? (
					<div className="space-y-2.5 py-4" aria-busy="true">
						{isColdStarting && (
							<p className="text-center text-[12px] text-muted-foreground animate-pulse">
								Waking AI workspace…
							</p>
						)}
						{[0, 1, 2, 3].map((i) => (
							<div key={i} className="h-16 rounded-xl shimmer" />
						))}
					</div>
				) : documents.length > 0 ? (
					<div className="space-y-2">
						<div className="flex items-center justify-between px-1">
							<h2 className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground/65">
								Vault Index
							</h2>
							<span className="text-[11px] tabular-nums text-muted-foreground/75">
								{documents.length}
								{totalDocuments > documents.length
									? ` of ${totalDocuments}`
									: ''}{' '}
								document{documents.length === 1 ? '' : 's'}
							</span>
						</div>

						<div className="divide-y divide-border/60 rounded-2xl border border-border/70 bg-card/45 overflow-hidden">
							<AnimatePresence initial={false}>
								{documents.map((doc) => (
									<VaultDocumentRow
										key={doc.id}
										doc={doc}
										departments={departments}
										isAdmin={isAdmin}
										isUpdating={updatingId === doc.id}
										isDeleting={deletingId === doc.id}
										isStartingChat={isStartingChatId === doc.id}
										onDepartmentChange={(deptId) =>
											void handleDepartmentChange(doc, deptId)
										}
										onToggleVisibility={() => void handleVisibilityToggle(doc)}
										onAskInChat={() => void handleAskInChat(doc)}
										onDelete={() => void handleDeleteDocument(doc)}
									/>
								))}
							</AnimatePresence>
						</div>
					</div>
				) : (
					<VaultEmptyState
						hasActiveFilters={hasActiveFilters}
						isSeedingDemo={isSeedingDemo}
						onClearFilters={() => {
							setSearchQuery('');
							setSelectedDepartmentId(null);
							setStatusFilter('all');
						}}
						onSeedDemo={() => void handleSeedDemo()}
					/>
				)}
			</div>
		</div>
	);
}
