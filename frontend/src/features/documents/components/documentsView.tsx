'use client';

import { cn } from '@/src/lib/utils';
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
import { useId, useRef, useState, type DragEvent } from 'react';
import { createConversation, updateConversation } from '../../chat/lib/chatHistory';
import { uploadRagDocumentWithProgress } from '../lib/ragClient';
import { deleteRagDocuments } from '../lib/ragClient';
import type { UploadingFile } from './documentUploader';

const ACCEPTED = '.pdf,application/pdf';

export default function DocumentsView() {
	const router = useRouter();
	const inputId = useId();
	const inputRef = useRef<HTMLInputElement>(null);
	const [isDragging, setIsDragging] = useState(false);
	const [isStartingChat, setIsStartingChat] = useState<string | null>(null);

	const { files, addFile, updateFile, removeFile } = useUploadStore();
	const bumpConversationsDirty = useChatStore((s) => s.bumpConversationsDirty);
	const setPendingPrompt = useChatStore((s) => s.setPendingPrompt);

	const uploadFiles = async (fileList: FileList | File[]) => {
		const selected = Array.from(fileList).filter((f) =>
			f.type === 'application/pdf' || f.name.endsWith('.pdf'),
		);
		if (!selected.length) return;

		const conversation = await createConversation({
			title: selected.length === 1 ? selected[0].name : `${selected.length} documents`,
			is_draft: true,
		});

		await Promise.all(
			selected.map(async (file) => {
				const tempId = crypto.randomUUID();
				addFile({
					id: tempId,
					file,
					progress: 0,
					status: 'uploading',
					fileId: '',
					fileName: '',
				});
				try {
					const response = await uploadRagDocumentWithProgress({
						file,
						conversation_id: conversation.id,
						chunk_size: 1000,
						chunk_overlap: 200,
						parser_strategy: 'speed',
						onProgress: (p) => updateFile(tempId, { progress: p }),
					});
					updateFile(tempId, {
						progress: 100,
						status: 'uploaded',
						error: undefined,
						vectorIndex: response.vector_index,
						documentIds: response.document_ids,
						conversationId: response.conversation_id,
						fileId: response.file_id,
						fileName: response.file_name,
					});
				} catch (err) {
					updateFile(tempId, {
						status: 'error',
						error: err instanceof Error ? err.message : 'Upload failed',
					});
				}
			}),
		);
	};

	const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
		if (e.target.files) void uploadFiles(e.target.files);
		e.target.value = '';
	};

	const handleDrop = (e: DragEvent<HTMLDivElement>) => {
		e.preventDefault();
		setIsDragging(false);
		if (e.dataTransfer.files) void uploadFiles(e.dataTransfer.files);
	};

	const handleRemove = async (file: UploadingFile) => {
		removeFile(file.id);
		if (file.documentIds && file.vectorIndex) {
			try {
				await deleteRagDocuments({
					vector_index: file.vectorIndex,
					document_ids: file.documentIds,
				});
			} catch {
				/* ignore */
			}
		}
	};

	const handleStartChat = async (file: UploadingFile) => {
		if (!file.conversationId || file.status !== 'uploaded') return;
		setIsStartingChat(file.id);
		try {
			await updateConversation(file.conversationId, {
				title: file.fileName || file.file.name,
				is_draft: false,
			});
			bumpConversationsDirty();
			setPendingPrompt(`Summarize the key points from "${file.fileName || file.file.name}"`);
			router.push(`/chat/${file.conversationId}`);
		} catch {
			setIsStartingChat(null);
		}
	};

	const uploadedFiles = files.filter((f) => f.status !== 'error' || true);

	return (
		<div className="flex h-full flex-col overflow-y-auto bg-chat-screen">
			{/* Page header */}
			<div className="sticky top-0 z-10 border-b border-border bg-background px-6 py-4">
				<div className="mx-auto max-w-3xl flex items-center justify-between">
					<div>
						<h1 className="text-[15px] font-semibold text-foreground">Documents</h1>
						<p className="mt-0.5 text-[12px] text-muted-foreground">
							Upload PDFs to analyze and chat with your documents
						</p>
					</div>

					<button
						type="button"
						onClick={() => inputRef.current?.click()}
						className={cn(
							'inline-flex items-center gap-2 rounded-md px-3.5 py-2',
							'bg-primary text-primary-foreground text-[13px] font-medium',
							'hover:bg-primary/90 transition-colors duration-150',
						)}
					>
						<Upload className="h-3.5 w-3.5" />
						Upload PDF
					</button>
				</div>
			</div>

			<div className="mx-auto w-full max-w-3xl flex-1 px-6 py-8 space-y-8">
				{/* Drop zone */}
				<div
					onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
					onDragEnter={(e) => { e.preventDefault(); setIsDragging(true); }}
					onDragLeave={(e) => { e.preventDefault(); setIsDragging(false); }}
					onDrop={handleDrop}
					onClick={() => inputRef.current?.click()}
					className={cn(
						'relative flex cursor-pointer flex-col items-center justify-center gap-4',
						'rounded-xl border-2 border-dashed px-8 py-14',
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
							'border border-border bg-background shadow-sm',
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
							{isDragging ? 'Drop your PDFs here' : 'Drag & drop PDFs here'}
						</p>
						<p className="mt-1 text-[12px] text-muted-foreground">
							or click to browse files · PDF only · up to 50MB each
						</p>
					</div>
				</div>

				{/* File list */}
				{uploadedFiles.length > 0 && (
					<div className="space-y-3">
						<h2 className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground/60">
							Uploaded this session
						</h2>

						<div className="divide-y divide-border rounded-xl border border-border bg-card overflow-hidden">
							{uploadedFiles.map((file) => (
								<FileRow
									key={file.id}
									file={file}
									isStartingChat={isStartingChat === file.id}
									onStartChat={() => void handleStartChat(file)}
									onRemove={() => void handleRemove(file)}
								/>
							))}
						</div>
					</div>
				)}

				{/* Empty state — shown when no files */}
				{uploadedFiles.length === 0 && (
					<div className="flex flex-col items-center gap-3 py-6 text-center">
						<p className="text-[13px] text-muted-foreground">
							No documents uploaded yet. Upload a PDF to start analyzing it with AI.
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
	const sizeKB = Math.round(file.file.size / 1024);
	const sizeFmt = sizeKB > 1024 ? `${(sizeKB / 1024).toFixed(1)} MB` : `${sizeKB} KB`;

	return (
		<div className="flex items-center gap-4 px-4 py-3">
			{/* Icon */}
			<div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-background">
				<FileText className="h-4 w-4 text-muted-foreground" />
			</div>

			{/* Name + size */}
			<div className="min-w-0 flex-1">
				<p className="truncate text-[13px] font-medium text-foreground">{name}</p>
				<div className="mt-0.5 flex items-center gap-2">
					<span className="text-[11px] text-muted-foreground">{sizeFmt}</span>
					{file.status === 'uploading' && (
						<>
							<span className="text-muted-foreground/30">·</span>
							<span className="text-[11px] text-muted-foreground">
								{file.progress}% uploaded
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

				{/* Progress bar */}
				{file.status === 'uploading' && (
					<div className="mt-2 h-0.5 w-full overflow-hidden rounded-full bg-border">
						<div
							className="h-full rounded-full bg-primary transition-all duration-300"
							style={{ width: `${file.progress}%` }}
						/>
					</div>
				)}
			</div>

			{/* Status + actions */}
			<div className="flex shrink-0 items-center gap-2">
				{file.status === 'uploading' && (
					<Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
				)}

				{file.status === 'uploaded' && (
					<>
						<CheckCircle2 className="h-4 w-4 text-green-500 shrink-0" />

						<button
							type="button"
							onClick={onStartChat}
							disabled={isStartingChat}
							className={cn(
								'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5',
								'border border-border bg-background text-[12px] font-medium text-foreground',
								'hover:border-primary/40 hover:text-primary transition-colors duration-150',
								'disabled:pointer-events-none disabled:opacity-50',
							)}
						>
							{isStartingChat ? (
								<Loader2 className="h-3 w-3 animate-spin" />
							) : (
								<MessageSquarePlus className="h-3 w-3" />
							)}
							Chat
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
						'flex h-7 w-7 items-center justify-center rounded-md',
						'text-muted-foreground/50 hover:bg-muted hover:text-destructive',
						'transition-colors duration-150',
					)}
				>
					<Trash2 className="h-3.5 w-3.5" />
				</button>
			</div>
		</div>
	);
}
