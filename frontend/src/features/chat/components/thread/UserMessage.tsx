'use client';

import { UserAvatar } from '@clerk/nextjs';
import { FileText, Pencil } from 'lucide-react';
import { type KeyboardEvent, useEffect, useRef, useState } from 'react';
import type { AttachedFile } from '@/src/features/documents/types/documentTypes';
import { cn, isMacPlatform } from '@/src/lib/utils';

interface UserMessageProps {
	content: string;
	attachedFiles?: AttachedFile[];
	canEdit?: boolean;
	onEdit?: (nextContent: string) => void;
}

const MAX_EDITOR_HEIGHT_PX = 240;

export default function UserMessage({
	content,
	attachedFiles,
	canEdit = false,
	onEdit,
}: UserMessageProps) {
	const [isEditing, setIsEditing] = useState(false);
	const [draft, setDraft] = useState(content);
	const textareaRef = useRef<HTMLTextAreaElement>(null);

	const hasFiles = Boolean(attachedFiles && attachedFiles.length > 0);
	const trimmedDraft = draft.trim();
	const canSave = trimmedDraft.length > 0;
	const showEditAction = canEdit && Boolean(onEdit);

	useEffect(() => {
		if (!isEditing) {
			setDraft(content);
		}
	}, [content, isEditing]);

	useEffect(() => {
		if (!isEditing) return;
		const el = textareaRef.current;
		if (!el) return;

		el.style.height = 'auto';
		el.style.height = `${Math.min(el.scrollHeight, MAX_EDITOR_HEIGHT_PX)}px`;
		el.focus();
		const len = el.value.length;
		el.setSelectionRange(len, len);
	}, [isEditing]);

	const handleDraftChange = (nextValue: string) => {
		setDraft(nextValue);
		const el = textareaRef.current;
		if (!el) return;
		el.style.height = 'auto';
		el.style.height = `${Math.min(el.scrollHeight, MAX_EDITOR_HEIGHT_PX)}px`;
	};

	const handleStartEdit = () => {
		if (!showEditAction) return;
		setDraft(content);
		setIsEditing(true);
	};

	const handleCancel = () => {
		setIsEditing(false);
		setDraft(content);
	};

	const handleSave = () => {
		if (!canSave || !onEdit) return;
		setIsEditing(false);
		onEdit(trimmedDraft);
	};

	const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
		if (e.key === 'Escape') {
			e.preventDefault();
			handleCancel();
			return;
		}
		const modKey = isMacPlatform() ? e.metaKey : e.ctrlKey;
		if (modKey && e.key === 'Enter') {
			e.preventDefault();
			handleSave();
		}
	};

	return (
		<div className="flex items-end justify-end gap-2.5 py-3.5 group animate-fade-up">
			<div
				className={cn(
					'flex flex-col items-end gap-1.5',
					isEditing
						? 'w-full max-w-[88%] sm:max-w-[78%]'
						: 'max-w-[78%] sm:max-w-[72%]',
				)}
			>
				{hasFiles && (
					<div className="flex flex-wrap justify-end gap-1.5">
						{attachedFiles!.map((file, idx) => (
							<div
								key={`${file.file_id}-${idx}`}
								className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 py-1 text-[11.5px] font-medium text-foreground shadow-xs"
							>
								<FileText className="h-3.5 w-3.5 text-primary shrink-0" />
								<span className="max-w-48 truncate">{file.file_name}</span>
							</div>
						))}
					</div>
				)}

				{isEditing ? (
					<div className="w-full rounded-2xl bg-chat-input border border-primary/40 shadow-sm p-3.5">
						<textarea
							ref={textareaRef}
							value={draft}
							onChange={(e) => handleDraftChange(e.target.value)}
							onKeyDown={handleKeyDown}
							rows={1}
							aria-label="Edit message"
							className={cn(
								'w-full resize-none bg-transparent text-[14.5px] leading-relaxed',
								'text-foreground placeholder:text-muted-foreground/60',
								'border-0 outline-none focus:outline-none focus:ring-0',
								'max-h-[240px] overflow-y-auto scrollbar-thin',
							)}
						/>

						<div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-2.5">
							<span className="text-[11.5px] text-muted-foreground">
								{hasFiles
									? 'Attached PDFs remain in context · Later turns will be replaced.'
									: 'Later turns will be replaced.'}
							</span>

							<div className="flex items-center gap-1.5">
								<button
									type="button"
									onClick={handleCancel}
									className={cn(
										'inline-flex h-7 items-center rounded-lg px-2.5 cursor-pointer',
										'border border-border bg-card text-[12px] font-medium text-muted-foreground',
										'hover:bg-muted hover:text-foreground transition-colors duration-150',
									)}
								>
									Cancel
								</button>

								<button
									type="button"
									onClick={handleSave}
									disabled={!canSave}
									className={cn(
										'inline-flex h-7 items-center rounded-lg px-3 cursor-pointer',
										'bg-primary text-[12px] font-medium text-primary-foreground',
										'hover:bg-primary/90 transition-colors duration-150',
										'disabled:cursor-not-allowed disabled:opacity-45',
									)}
								>
									Save &amp; Regenerate
								</button>
							</div>
						</div>
					</div>
				) : (
					<div className="flex items-center gap-1.5">
						{showEditAction && (
							<button
								type="button"
								onClick={handleStartEdit}
								aria-label="Edit message"
								title="Edit message"
								className={cn(
									'flex h-7 w-7 shrink-0 items-center justify-center rounded-lg cursor-pointer',
									'text-muted-foreground hover:bg-muted hover:text-foreground',
									'opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 focus:opacity-100',
									'transition-all duration-150',
								)}
							>
								<Pencil className="h-3.5 w-3.5" />
							</button>
						)}

						<div
							className={cn(
								'rounded-2xl rounded-br-sm',
								'bg-chat-user border border-chat-user-border',
								'px-4 py-3',
								'shadow-xs',
							)}
						>
							<p className="whitespace-pre-wrap text-[14.5px] leading-relaxed text-chat-user-text">
								{content}
							</p>
						</div>
					</div>
				)}
			</div>

			<div className="shrink-0 self-end pb-0.5">
				<UserAvatar
					appearance={{
						elements: {
							avatarBox: 'w-7 h-7 rounded-full ring-1 ring-border',
						},
					}}
				/>
			</div>
		</div>
	);
}
