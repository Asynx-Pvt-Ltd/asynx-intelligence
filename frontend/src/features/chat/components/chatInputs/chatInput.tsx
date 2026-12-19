'use client';

import {
	type FormEvent,
	type KeyboardEvent,
	useMemo,
	useRef,
	useState,
	useEffect,
	type Dispatch,
	type SetStateAction,
} from 'react';
import { ArrowUp, Loader2, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn, isMacPlatform } from '@/src/lib/utils';
import { useUploadStore } from '@/src/stores/document/uploadStore';
import { DocumentUploader } from '@/src/features/documents/components/documentUploader';
import UploadFileList from '@/src/features/documents/components/uploadFileList';
import { useDocumentUpload } from '@/src/features/documents/hooks/useDocumentUpload';
import {
	MAX_PDF_LABEL,
	selectScopedFiles,
} from '@/src/features/documents/lib/documentUtils';
import type { UploadingFile } from '@/src/features/documents/types/documentTypes';
import { Textarea } from '@/src/components/ui/textarea';
import type { ChatModel } from '@/src/features/chat/types/chatModels';
import ModelSelector from '@/src/components/chat/ModelSelector';

export type ChatInputPromptSeed = {
	text: string;
	version: number;
};

type ChatSubmitPayload = {
	prompt: string;
	files: UploadingFile[];
	model: ChatModel;
};

type SendState = 'idle' | 'sending' | 'done';

interface ChatInputProps {
	onSubmit: (payload: ChatSubmitPayload) => Promise<void> | void;
	onFilesSelected: (files: File[]) => void;
	selectedModel: ChatModel;
	onModelChange:
		| Dispatch<SetStateAction<ChatModel>>
		| ((nextModel: ChatModel) => void);
	scopeKey?: string;
	placeholder?: string;
	disabled?: boolean;
	isSubmitting?: boolean;
	hideModelSelector?: boolean;
	promptSeed?: ChatInputPromptSeed;
	className?: string;
}

const MAX_LINES = 6;
const LINE_HEIGHT = 24;
const MIN_HEIGHT = 44;

export default function ChatInput({
	onSubmit,
	onFilesSelected,
	selectedModel,
	onModelChange,
	scopeKey = 'starter',
	placeholder = `Ask anything or attach a file (up to ${MAX_PDF_LABEL})…`,
	disabled = false,
	isSubmitting = false,
	hideModelSelector = false,
	promptSeed,
	className,
}: ChatInputProps) {
	const [prompt, setPrompt] = useState(promptSeed?.text ?? '');
	const [sendState, setSendState] = useState<SendState>('idle');
	const textareaRef = useRef<HTMLTextAreaElement>(null);
	const doneTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
	const rafRef = useRef<number | null>(null);
	const allFiles = useUploadStore((s) => s.files);
	const { removeUploadedFile } = useDocumentUpload();

	const files = useMemo(
		() => selectScopedFiles(allFiles, scopeKey),
		[allFiles, scopeKey],
	);

	const trimmed = prompt.trim();
	const charCount = trimmed.length;
	const showCount = charCount > 240;

	const hasUploadingFile = useMemo(
		() => files.some((f) => f.status === 'uploading'),
		[files],
	);

	const hasErroredFile = useMemo(
		() => files.some((f) => f.status === 'error'),
		[files],
	);

	const canSubmit =
		!disabled &&
		!isSubmitting &&
		!hasUploadingFile &&
		!hasErroredFile &&
		trimmed.length > 0;

	const resizeTextarea = () => {
		const el = textareaRef.current;
		if (!el) return;
		el.style.height = 'auto';
		el.style.height = `${Math.min(el.scrollHeight, MAX_LINES * LINE_HEIGHT + 16)}px`;
	};

	const [prevSeedVersion, setPrevSeedVersion] = useState(
		promptSeed?.version ?? 0,
	);
	if (promptSeed && promptSeed.version !== prevSeedVersion) {
		setPrevSeedVersion(promptSeed.version);
		if (promptSeed.version > 0) {
			setPrompt(promptSeed.text);
		}
	}

	useEffect(() => {
		resizeTextarea();
	}, [prompt]);

	useEffect(() => {
		if (!promptSeed || promptSeed.version === 0) return;
		if (rafRef.current !== null) {
			cancelAnimationFrame(rafRef.current);
		}
		rafRef.current = requestAnimationFrame(() => {
			rafRef.current = null;
			const el = textareaRef.current;
			if (!el) return;
			el.focus();
			const len = el.value.length;
			el.setSelectionRange(len, len);
		});

		return () => {
			if (rafRef.current !== null) {
				cancelAnimationFrame(rafRef.current);
				rafRef.current = null;
			}
		};
	}, [promptSeed]);

	useEffect(() => {
		return () => {
			if (doneTimerRef.current !== null) {
				clearTimeout(doneTimerRef.current);
			}
			if (rafRef.current !== null) {
				cancelAnimationFrame(rafRef.current);
			}
		};
	}, []);

	const removeFileContext = (file: UploadingFile) => {
		void removeUploadedFile(file);
	};

	const handleSubmit = async (e?: FormEvent) => {
		e?.preventDefault();
		if (!canSubmit) return;

		const value = trimmed;
		setPrompt('');

		if (textareaRef.current) {
			textareaRef.current.style.height = `${MIN_HEIGHT}px`;
		}

		setSendState('sending');

		try {
			await onSubmit({
				prompt: value,
				files,
				model: selectedModel,
			});

			setSendState('done');
			if (doneTimerRef.current !== null) {
				clearTimeout(doneTimerRef.current);
			}
			doneTimerRef.current = setTimeout(() => {
				doneTimerRef.current = null;
				setSendState('idle');
			}, 1200);
		} catch {
			setPrompt(value);
			setSendState('idle');
		}
	};

	const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
		const modKey = isMacPlatform() ? e.metaKey : e.ctrlKey;

		if (e.key === 'Enter' && !e.shiftKey && !modKey) {
			e.preventDefault();
			void handleSubmit();
		}

		if (e.key === 'Enter' && modKey) {
			e.preventDefault();
			void handleSubmit();
		}
	};

	const isSending = isSubmitting || sendState === 'sending';

	return (
		<form onSubmit={handleSubmit} className={cn('w-full', className)}>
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
						onRemoveFile={removeFileContext}
						disabled={disabled}
					/>
				)}

				<div className="flex items-end gap-3 px-4 pt-3 pb-1">
					<Textarea
						ref={textareaRef}
						id="chat-prompt"
						value={prompt}
						onChange={(e) => setPrompt(e.target.value)}
						onKeyDown={handleKeyDown}
						placeholder={placeholder}
						disabled={disabled || isSending}
						rows={1}
						aria-label="Chat message input"
						aria-multiline="true"
						style={{ minHeight: `${MIN_HEIGHT}px` }}
						className={cn(
							'flex-1 resize-none bg-transparent text-[14.5px] leading-6',
							'text-foreground placeholder:text-muted-foreground/60',
							'border-0 outline-none focus:ring-0 focus:outline-none',
							'py-2 scrollbar-thin',
							'disabled:cursor-not-allowed disabled:opacity-50',
							'transition-colors duration-150',
						)}
					/>
				</div>

				<div className="flex items-center justify-between px-3 pb-2.5 pt-0">
					<div className="flex items-center gap-1">
						<DocumentUploader
							onFilesSelected={onFilesSelected}
							disabled={disabled || isSending}
							multiple
							className="contents"
						/>
					</div>

					<div className="flex items-center gap-2">
						{!hideModelSelector && (
							<ModelSelector
								value={selectedModel}
								onChange={onModelChange}
								disabled={disabled || isSending}
							/>
						)}

						<AnimatePresence>
							{showCount && (
								<motion.span
									initial={{ opacity: 0, x: 4 }}
									animate={{ opacity: 1, x: 0 }}
									exit={{ opacity: 0, x: 4 }}
									className={cn(
										'text-[11px] tabular-nums',
										charCount > 3000
											? 'text-destructive'
											: 'text-muted-foreground/60',
									)}
								>
									{charCount.toLocaleString()}
								</motion.span>
							)}
						</AnimatePresence>

						<motion.button
							type="submit"
							disabled={!canSubmit && sendState !== 'done'}
							aria-label={isSending ? 'Sending…' : 'Send message'}
							whileHover={canSubmit ? { scale: 1.04 } : undefined}
							whileTap={canSubmit ? { scale: 0.95 } : undefined}
							className={cn(
								'relative flex h-8 w-8 items-center justify-center rounded-lg cursor-pointer',
								'transition-colors duration-150',
								canSubmit || sendState === 'done'
									? 'bg-primary text-primary-foreground hover:bg-primary/90'
									: 'bg-muted text-muted-foreground/40 cursor-not-allowed',
							)}
						>
							<AnimatePresence mode="wait" initial={false}>
								{sendState === 'done' ? (
									<motion.div
										key="check"
										initial={{ opacity: 0, scale: 0.6 }}
										animate={{ opacity: 1, scale: 1 }}
										exit={{ opacity: 0, scale: 0.6 }}
										transition={{ duration: 0.14 }}
									>
										<Check className="h-4 w-4" />
									</motion.div>
								) : isSending ? (
									<motion.div
										key="loading"
										initial={{ opacity: 0, scale: 0.6 }}
										animate={{ opacity: 1, scale: 1 }}
										exit={{ opacity: 0, scale: 0.6 }}
										transition={{ duration: 0.14 }}
									>
										<Loader2 className="h-4 w-4 animate-spin" />
									</motion.div>
								) : (
									<motion.div
										key="arrow"
										initial={{ opacity: 0, scale: 0.6 }}
										animate={{ opacity: 1, scale: 1 }}
										exit={{ opacity: 0, scale: 0.6 }}
										transition={{ duration: 0.14 }}
									>
										<ArrowUp className="h-4 w-4" />
									</motion.div>
								)}
							</AnimatePresence>
						</motion.button>
					</div>
				</div>
			</div>
		</form>
	);
}
