'use client';

import { ComposerPrimitive } from '@assistant-ui/react';
import { ArrowUp, Square } from 'lucide-react';
import { type Dispatch, type SetStateAction, useMemo } from 'react';
import { cn } from '@/src/lib/utils';
import { useUploadStore } from '@/src/stores/document/uploadStore';
import { DocumentUploader } from '@/src/features/documents/components/documentUploader';
import UploadFileList from '@/src/features/documents/components/uploadFileList';
import { useDocumentUpload } from '@/src/features/documents/hooks/useDocumentUpload';
import {
	MAX_PDF_LABEL,
	selectScopedFiles,
} from '@/src/features/documents/lib/documentUtils';
import type { UploadingFile } from '@/src/features/documents/types/documentTypes';
import type { ChatModel } from '@/src/features/chat/types/chatModels';
import ContextScopePicker from '@/src/components/chat/ContextScopePicker';
import ModelSelector from '@/src/components/chat/ModelSelector';

interface AsynxComposerProps {
	selectedModel: ChatModel;
	onModelChange: Dispatch<SetStateAction<ChatModel>> | ((m: ChatModel) => void);
	onStopStreaming?: () => void;
	conversationId: string;
	disabled?: boolean;
	isLoading?: boolean;
	placeholder?: string;
}

export default function AsynxComposer({
	selectedModel,
	onModelChange,
	onStopStreaming,
	conversationId,
	disabled = false,
	isLoading = false,
	placeholder = `Ask a follow-up or attach a file (up to ${MAX_PDF_LABEL})…`,
}: AsynxComposerProps) {
	const allFiles = useUploadStore((s) => s.files);
	const { uploadFiles, removeUploadedFile } = useDocumentUpload();

	const files = useMemo(
		() => selectScopedFiles(allFiles, conversationId),
		[allFiles, conversationId],
	);

	const hasUploadingFile = useMemo(
		() => files.some((f) => f.status === 'uploading'),
		[files],
	);

	const hasErroredFile = useMemo(
		() => files.some((f) => f.status === 'error'),
		[files],
	);

	const handleFilesSelected = (selectedFiles: File[]) => {
		void uploadFiles({
			files: selectedFiles,
			scopeKey: conversationId,
			conversationId,
			parserStrategy: 'speed',
		});
	};

	const handleRemoveFile = (file: UploadingFile) => {
		void removeUploadedFile(file);
	};

	return (
		<ComposerPrimitive.Root className="w-full">
			<div
				className={cn(
					'relative w-full rounded-2xl',
					'bg-chat-input border border-chat-input-border',
					'shadow-float',
					'transition-[border-color,box-shadow] duration-150',
					'focus-within:border-primary/45 focus-within:shadow-md',
				)}
			>
				{files.length > 0 && (
					<UploadFileList
						files={files}
						onRemoveFile={handleRemoveFile}
						disabled={disabled}
					/>
				)}

				<div className="flex items-end gap-2 px-4 pt-3 pb-1.5">
					<ComposerPrimitive.Input
						placeholder={placeholder}
						disabled={disabled || isLoading}
						rows={1}
						className={cn(
							'flex-1 resize-none bg-transparent text-[14.5px] leading-6',
							'text-foreground placeholder:text-muted-foreground/60',
							'border-0 outline-none focus:ring-0 focus:outline-none',
							'max-h-[140px] overflow-y-auto scrollbar-thin',
							'disabled:cursor-not-allowed disabled:opacity-50',
							'[field-sizing:content]',
						)}
					/>
				</div>

				<div className="flex items-center justify-between px-3 pb-2.5">
					<div className="flex items-center gap-1">
						<DocumentUploader
							onFilesSelected={handleFilesSelected}
							disabled={disabled || isLoading}
							multiple
							className="contents"
						/>
						<ContextScopePicker
							scopeKey={conversationId}
							disabled={disabled || isLoading}
						/>
					</div>

					<div className="flex items-center gap-2">
						<ModelSelector
							value={selectedModel}
							onChange={onModelChange}
							disabled={disabled || isLoading}
						/>

						{isLoading ? (
							<ComposerPrimitive.Cancel asChild>
								<button
									type="button"
									onClick={onStopStreaming}
									aria-label="Stop generating"
									title="Stop generating"
									className={cn(
										'flex h-8 w-8 items-center justify-center rounded-lg cursor-pointer',
										'bg-foreground text-background',
										'transition-[transform,opacity] duration-150 hover:opacity-85 active:scale-95',
									)}
								>
									<Square className="h-3.5 w-3.5 fill-current" />
								</button>
							</ComposerPrimitive.Cancel>
						) : (
							<ComposerPrimitive.Send asChild>
								<button
									type="submit"
									aria-label="Send message"
									disabled={disabled || hasUploadingFile || hasErroredFile}
									className={cn(
										'flex h-8 w-8 items-center justify-center rounded-lg cursor-pointer',
										'transition-[transform,colors] duration-150 hover:scale-[1.03] active:scale-95',
										'bg-primary text-primary-foreground',
										'hover:bg-primary/90',
										'disabled:bg-muted disabled:text-muted-foreground/40 disabled:cursor-not-allowed disabled:hover:scale-100',
									)}
								>
									<ArrowUp className="h-4 w-4" />
								</button>
							</ComposerPrimitive.Send>
						)}
					</div>
				</div>
			</div>
		</ComposerPrimitive.Root>
	);
}
