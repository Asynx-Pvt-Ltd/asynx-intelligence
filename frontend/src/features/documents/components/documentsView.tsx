'use client';

import { cn } from '@/src/lib/utils';
import { getStoredDefaultModel } from '@/src/lib/modelPreferences';
import { useChatStore } from '@/src/stores/chat/chatStore';
import { useUploadStore } from '@/src/stores/document/uploadStore';
import {
	CheckCircle2,
	FileText,
	Loader2,
	MessageSquarePlus,
	Trash2,
	Upload,
	XCircle,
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
	formatFileSize,
	MAX_PDF_LABEL,
	selectScopedFiles,
} from '@/src/features/documents/lib/documentUtils';
import type {
	ParserStrategy,
	UploadingFile,
} from '@/src/features/documents/types/documentTypes';

const ACCEPTED = '.pdf,application/pdf';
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
			<div className="sticky top-0 z-10 border-b border-border bg-background/90 backdrop-blur-md px-5 sm:px-6 py-4">
				<div className="mx-auto max-w-3xl flex flex-wrap items-center justify-between gap-4">
					<div>
						<h1 className="text-[15px] font-semibold text-foreground">
							Documents
						</h1>
						<p className="mt-0.5 text-[12.5px] text-muted-foreground">
							Index PDFs into organization-scoped PGVector retrieval for grounded Q&amp;A
						</p>
					</div>

					<div className="flex items-center gap-2.5">
						<div
							role="group"
							aria-label="Parser strategy"
							className="inline-flex items-center rounded-lg border border-border bg-card p-0.5 text-[11.5px]"
						>
							{(['speed', 'quality'] as const).map((strategy) => (
								<button
									key={strategy}
									type="button"
									onClick={() => setParserStrategy(strategy)}
									className={cn(
										'rounded-md px-2.5 py-1 font-medium capitalize transition-colors cursor-pointer',
										parserStrategy === strategy
											? 'bg-primary-subtle text-primary'
											: 'text-muted-foreground hover:text-foreground',
									)}
								>
									{strategy}
								</button>
							))}
						</div>

						<button
							type="button"
							onClick={() => inputRef.current?.click()}
							className={cn(
								'inline-flex items-center gap-2 rounded-lg px-3.5 py-2 cursor-pointer',
								'bg-primary text-primary-foreground text-[13px] font-medium',
								'hover:bg-primary/90 transition-colors duration-150',
							)}
						>
							<Upload className="h-3.5 w-3.5" />
							Upload PDF
						</button>
					</div>
				</div>
			</div>

			<div className="mx-auto w-full max-w-3xl flex-1 px-5 sm:px-6 py-8 space-y-8">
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
						'relative flex cursor-pointer flex-col items-center justify-center gap-4',
						'rounded-2xl border-2 border-dashed px-8 py-14',
						'transition-colors duration-150',
						isDragging
							? 'border-primary bg-primary-subtle'
							: 'border-border bg-card hover:border-primary/40 hover:bg-primary-subtle/40',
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

					<div
						className={cn(
							'flex h-12 w-12 items-center justify-center rounded-xl',
							'border border-border bg-background shadow-xs',
							isDragging && 'border-primary/30 bg-primary-subtle',
						)}
					>
						<FileText
							className={cn(
								'h-5 w-5',
								isDragging ? 'text-primary' : 'text-muted-foreground',
							)}
						/>
					</div>

					<div className="text-center">
						<p className="text-sm font-medium text-foreground">
							{isDragging ? 'Drop PDFs here to index' : 'Drag & drop PDFs here'}
						</p>
						<p className="mt-1 text-[12px] text-muted-foreground">
							or click to browse · PDF only · Up to {MAX_PDF_LABEL} per file · Organization-scoped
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
						className="rounded-xl border border-destructive/20 bg-destructive/5 px-4 py-2.5 text-[12.5px] text-destructive"
					>
						{uploadError}
					</div>
				)}

				{/* File list */}
				{sessionFiles.length > 0 && (
					<div className="space-y-3">
						<h2 className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground/70">
							Indexed this session
						</h2>

						<div className="divide-y divide-border rounded-2xl border border-border bg-card overflow-hidden">
							{sessionFiles.map((file) => (
								<FileRow
									key={file.id}
									file={file}
									isStartingChat={isStartingChat === file.id}
									onStartChat={() => void handleStartChat(file)}
									onRemove={() => handleRemove(file)}
								/>
							))}
						</div>
					</div>
				)}

				{/* Empty state */}
				{sessionFiles.length === 0 && (
					<div className="flex flex-col items-center gap-3 py-4 text-center">
						<p className="text-[13px] text-muted-foreground max-w-md leading-relaxed">
							No documents indexed in this session. Upload a PDF (up to {MAX_PDF_LABEL}) to
							query it with semantic retrieval.
						</p>
					</div>
				)}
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
		<div className="flex items-center gap-4 px-4 py-3.5">
			<div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-background">
				<FileText className="h-4 w-4 text-muted-foreground" />
			</div>

			<div className="min-w-0 flex-1">
				<p className="truncate text-[13px] font-medium text-foreground">{name}</p>
				<div className="mt-0.5 flex items-center gap-2">
					<span className="text-[11px] text-muted-foreground">{sizeFmt}</span>
					{file.status === 'uploading' && (
						<>
							<span className="text-muted-foreground/30">·</span>
							<span className="text-[11px] text-muted-foreground">
								{file.progress}% indexed
							</span>
						</>
					)}
					{file.status === 'error' && (
						<>
							<span className="text-muted-foreground/30">·</span>
							<span className="text-[11px] text-destructive">{file.error}</span>
						</>
					)}
				</div>

				{file.status === 'uploading' && (
					<div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-border">
						<div
							className="h-full rounded-full bg-primary transition-all duration-300"
							style={{ width: `${file.progress}%` }}
						/>
					</div>
				)}
			</div>

			<div className="flex shrink-0 items-center gap-2">
				{file.status === 'uploading' && (
					<Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
				)}

				{file.status === 'uploaded' && (
					<>
						<CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />

						<button
							type="button"
							onClick={onStartChat}
							disabled={isStartingChat}
							className={cn(
								'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 cursor-pointer',
								'border border-border bg-background text-[12px] font-medium text-foreground',
								'hover:border-primary-border hover:text-primary transition-colors duration-150',
								'disabled:pointer-events-none disabled:opacity-50',
							)}
						>
							{isStartingChat ? (
								<Loader2 className="h-3 w-3 animate-spin" />
							) : (
								<MessageSquarePlus className="h-3 w-3" />
							)}
							Ask in chat
						</button>
					</>
				)}

				{file.status === 'error' && (
					<XCircle className="h-4 w-4 text-destructive shrink-0" />
				)}

				<button
					type="button"
					onClick={onRemove}
					aria-label="Remove file"
					className={cn(
						'flex h-7 w-7 items-center justify-center rounded-lg cursor-pointer',
						'text-muted-foreground/60 hover:bg-muted hover:text-destructive',
						'transition-colors duration-150',
					)}
				>
					<Trash2 className="h-3.5 w-3.5" />
				</button>
			</div>
		</div>
	);
}
