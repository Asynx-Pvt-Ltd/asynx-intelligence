'use client';

import { cn } from '@/src/lib/utils';
import { getStoredDefaultModel } from '@/src/lib/modelPreferences';
import { useChatStore } from '@/src/stores/chat/chatStore';
import { useUploadStore } from '@/src/stores/document/uploadStore';
import { AnimatePresence, motion } from 'framer-motion';
import {
	FileText,
	Loader2,
	MessageSquarePlus,
	Trash2,
	Upload,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useId, useMemo, useRef, useState, type DragEvent } from 'react';
import QuotaBanner, {
	isQuotaErrorCode,
} from '@/src/features/chat/components/thread/QuotaBanner';
import {
	createConversation,
	updateConversation,
} from '@/src/features/chat/lib/chatHistory';
import { useDocumentUpload } from '@/src/features/documents/hooks/useDocumentUpload';
import {
	DOCUMENT_ACCEPT,
	formatFileSize,
	MAX_PDF_LABEL,
	selectScopedFiles,
	SUPPORTED_DOCUMENT_LABEL,
} from '@/src/features/documents/lib/documentUtils';
import type {
	ParserStrategy,
	UploadingFile,
} from '@/src/features/documents/types/documentTypes';

const ACCEPTED = DOCUMENT_ACCEPT;
const DOCUMENTS_SCOPE = 'documents';

export default function DocumentsView() {
	const router = useRouter();
	const inputId = useId();
	const inputRef = useRef<HTMLInputElement>(null);
	const [isDragging, setIsDragging] = useState(false);
	const [isStartingChat, setIsStartingChat] = useState<string | null>(null);
	const [parserStrategy, setParserStrategy] = useState<ParserStrategy>('speed');
	const [uploadError, setUploadError] = useState<string | null>(null);

	const allFiles = useUploadStore((s) => s.files);
	const updateFile = useUploadStore((s) => s.updateFile);
	const bumpConversationsDirty = useChatStore((s) => s.bumpConversationsDirty);
	const setPendingPrompt = useChatStore((s) => s.setPendingPrompt);
	const { uploadFiles, removeUploadedFile } = useDocumentUpload();

	const sessionFiles = useMemo(
		() => selectScopedFiles(allFiles, DOCUMENTS_SCOPE),
		[allFiles],
	);

	const quotaErrorFile = useMemo(
		() =>
			sessionFiles.find(
				(f) =>
					f.status === 'error' &&
					Boolean(f.error) &&
					isQuotaErrorCode(f.errorCode),
			),
		[sessionFiles],
	);

	const handleUploadFiles = (fileList: FileList | File[]) => {
		setUploadError(null);
		void uploadFiles({
			files: fileList,
			scopeKey: DOCUMENTS_SCOPE,
			parserStrategy,
			onError: (msg) => setUploadError(msg),
			ensureConversationId: async (validFiles) => {
				const conversation = await createConversation({
					title:
						validFiles.length === 1
							? validFiles[0].name
							: `${validFiles.length} documents`,
					is_draft: true,
				});
				return conversation.id;
			},
		});
	};

	const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
		if (e.target.files) handleUploadFiles(e.target.files);
		e.target.value = '';
	};

	const handleDrop = (e: DragEvent<HTMLDivElement>) => {
		e.preventDefault();
		setIsDragging(false);
		if (e.dataTransfer.files) handleUploadFiles(e.dataTransfer.files);
	};

	const handleRemove = (file: UploadingFile) => {
		void removeUploadedFile(file);
	};

	const handleStartChat = async (file: UploadingFile) => {
		if (!file.conversationId || file.status !== 'uploaded') return;
		setIsStartingChat(file.id);
		try {
			const fileName = file.fileName || file.file.name;
			await updateConversation(file.conversationId, {
				title: fileName,
				is_draft: false,
			});
			updateFile(file.id, { scopeKey: file.conversationId });
			bumpConversationsDirty();
			setPendingPrompt(`Summarize the key points from "${fileName}"`);
			const defaultModel = getStoredDefaultModel();
			router.push(`/chat/${file.conversationId}?model=${defaultModel}`);
		} catch {
			setIsStartingChat(null);
		}
	};

	return (
		<div className="flex h-full flex-col overflow-y-auto bg-chat-screen scrollbar-thin">
			{/* Page header */}
			<div className="sticky top-0 z-10 border-b border-border/60 bg-background/85 backdrop-blur-md px-5 sm:px-8 py-4">
				<div className="mx-auto max-w-3xl flex flex-wrap items-center justify-between gap-4">
					<div className="flex items-baseline gap-2.5">
						<h1 className="text-[15px] font-semibold tracking-tight text-foreground">
							Documents
						</h1>
						<span className="text-[12px] text-muted-foreground/75">
							Organization document index
						</span>
					</div>

					<div className="flex items-center gap-2.5">
						<div
							role="group"
							aria-label="Parser strategy"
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
												? 'High-accuracy layout & tables'
												: 'Fast text extraction'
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

						<motion.button
							type="button"
							whileTap={{ scale: 0.97 }}
							onClick={() => inputRef.current?.click()}
							className={cn(
								'inline-flex items-center gap-2 rounded-lg px-3.5 py-2 cursor-pointer',
								'bg-primary text-primary-foreground text-[13px] font-medium',
								'hover:bg-primary/90 transition-colors duration-150',
							)}
						>
							<Upload className="h-3.5 w-3.5" />
							<span>Upload file</span>
						</motion.button>
					</div>
				</div>
			</div>

			<div className="mx-auto w-full max-w-3xl flex-1 px-5 sm:px-8 py-10 space-y-10">
				{/* Drop zone */}
				<div
					onDragOver={(e) => {
						e.preventDefault();
						setIsDragging(true);
					}}
					onDragEnter={(e) => {
						e.preventDefault();
						setIsDragging(true);
					}}
					onDragLeave={(e) => {
						e.preventDefault();
						if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
							setIsDragging(false);
						}
					}}
					onDrop={handleDrop}
					onClick={() => inputRef.current?.click()}
					role="button"
					tabIndex={0}
					onKeyDown={(e) => {
						if (e.key === 'Enter' || e.key === ' ') {
							e.preventDefault();
							inputRef.current?.click();
						}
					}}
					className={cn(
						'group relative flex cursor-pointer flex-col items-center justify-center gap-4',
						'rounded-2xl border border-dashed px-8 py-16',
						'transition-all duration-200',
						isDragging
							? 'border-primary bg-primary-subtle/70 scale-[1.005]'
							: 'border-border/70 bg-card/45 hover:border-primary/45 hover:bg-card/85',
					)}
				>
					<input
						ref={inputRef}
						id={inputId}
						type="file"
						accept={ACCEPTED}
						multiple
						onChange={handleInputChange}
						className="sr-only"
					/>

					<motion.div
						animate={{
							scale: isDragging ? 1.06 : 1,
							y: isDragging ? -2 : 0,
						}}
						transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
						className={cn(
							'flex h-12 w-12 items-center justify-center rounded-2xl',
							'border border-border/60 bg-background/90 shadow-xs transition-colors',
							isDragging
								? 'border-primary/35 bg-primary-subtle'
								: 'group-hover:border-primary/25',
						)}
					>
						<FileText
							className={cn(
								'h-5 w-5 transition-colors',
								isDragging
									? 'text-primary'
									: 'text-muted-foreground group-hover:text-primary',
							)}
						/>
					</motion.div>

					<div className="text-center space-y-1">
						<p className="text-[14px] font-medium text-foreground">
							{isDragging ? 'Drop to index' : 'Drop files to index'}
						</p>
						<p className="text-[12px] text-muted-foreground/75">
							{SUPPORTED_DOCUMENT_LABEL} · Max {MAX_PDF_LABEL}
						</p>
					</div>
				</div>

				{/* Quota & pre-upload error banners */}
				{quotaErrorFile?.error && (
					<QuotaBanner message={quotaErrorFile.error} />
				)}
				{uploadError && !quotaErrorFile && (
					<div
						role="alert"
						className="rounded-xl border border-destructive/25 bg-destructive/5 px-4 py-2.5 text-[12.5px] text-destructive"
					>
						{uploadError}
					</div>
				)}

				{/* File list */}
				<AnimatePresence mode="wait">
					{sessionFiles.length > 0 ? (
						<motion.div
							key="file-list"
							initial={{ opacity: 0, y: 6 }}
							animate={{ opacity: 1, y: 0 }}
							exit={{ opacity: 0 }}
							transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
							className="space-y-3"
						>
							<div className="flex items-center justify-between px-1">
								<h2 className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground/65">
									Session
								</h2>
								<span className="text-[11px] text-muted-foreground/65">
									{sessionFiles.length}
								</span>
							</div>

							<div className="divide-y divide-border/60 border-y border-border/60">
								<AnimatePresence initial={false}>
									{sessionFiles.map((file) => (
										<FileRow
											key={file.id}
											file={file}
											isStartingChat={isStartingChat === file.id}
											onStartChat={() => void handleStartChat(file)}
											onRemove={() => handleRemove(file)}
										/>
									))}
								</AnimatePresence>
							</div>
						</motion.div>
					) : (
						<motion.div
							key="empty-state"
							initial={{ opacity: 0 }}
							animate={{ opacity: 1 }}
							exit={{ opacity: 0 }}
							className="py-2 text-center"
						>
							<p className="text-[12.5px] text-muted-foreground/70">
								No documents yet
							</p>
						</motion.div>
					)}
				</AnimatePresence>
			</div>
		</div>
	);
}

function FileRow({
	file,
	isStartingChat,
	onStartChat,
	onRemove,
}: {
	file: UploadingFile;
	isStartingChat: boolean;
	onStartChat: () => void;
	onRemove: () => void;
}) {
	const name = file.fileName || file.file.name;
	const sizeFmt = formatFileSize(file.file.size);

	return (
		<motion.div
			layout
			initial={{ opacity: 0, y: 6 }}
			animate={{ opacity: 1, y: 0 }}
			exit={{ opacity: 0, y: -4 }}
			transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
			className="group flex items-center gap-4 px-2 py-4 transition-colors hover:bg-card/50 rounded-xl"
		>
			<div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border/60 bg-card/80">
				<FileText className="h-4 w-4 text-muted-foreground" />
			</div>

			<div className="min-w-0 flex-1">
				<p className="truncate text-[13.5px] font-medium text-foreground">
					{name}
				</p>
				<div className="mt-0.5 flex items-center gap-2">
					<span
						title={
							file.status === 'uploaded'
								? 'Indexed'
								: file.status === 'uploading'
									? 'Indexing'
									: 'Failed'
						}
						className={cn(
							'h-1.5 w-1.5 shrink-0 rounded-full',
							file.status === 'uploaded' && 'bg-emerald-500',
							file.status === 'uploading' && 'bg-primary animate-pulse',
							file.status === 'error' && 'bg-destructive',
						)}
					/>
					<span className="text-[11.5px] text-muted-foreground/80">
						{sizeFmt}
					</span>
					{file.status === 'uploading' && (
						<>
							<span className="text-muted-foreground/30">·</span>
							<span className="text-[11.5px] tabular-nums text-muted-foreground">
								{file.progress}%
							</span>
						</>
					)}
					{file.status === 'error' && file.error && (
						<>
							<span className="text-muted-foreground/30">·</span>
							<span className="truncate text-[11.5px] text-destructive">
								{file.error}
							</span>
						</>
					)}
				</div>

				{file.status === 'uploading' && (
					<div className="mt-2 h-0.5 w-full overflow-hidden rounded-full bg-border/60">
						<motion.div
							className="h-full rounded-full bg-primary"
							initial={{ width: 0 }}
							animate={{ width: `${file.progress}%` }}
							transition={{ duration: 0.25 }}
						/>
					</div>
				)}
			</div>

			<div className="flex shrink-0 items-center gap-2">
				{file.status === 'uploading' && (
					<Loader2 className="h-4 w-4 animate-spin text-muted-foreground/70" />
				)}

				{file.status === 'uploaded' && (
					<motion.button
						type="button"
						whileTap={{ scale: 0.97 }}
						onClick={onStartChat}
						disabled={isStartingChat}
						className={cn(
							'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 cursor-pointer',
							'border border-border/60 bg-card/80 text-[12px] font-medium text-foreground',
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
				)}

				<button
					type="button"
					onClick={onRemove}
					aria-label="Remove file"
					className={cn(
						'flex h-7 w-7 items-center justify-center rounded-lg cursor-pointer',
						'text-muted-foreground/55 hover:bg-muted/70 hover:text-destructive',
						'transition-colors duration-150',
					)}
				>
					<Trash2 className="h-3.5 w-3.5" />
				</button>
			</div>
		</motion.div>
	);
}
