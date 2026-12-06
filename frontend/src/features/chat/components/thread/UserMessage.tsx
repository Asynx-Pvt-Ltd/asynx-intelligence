'use client';

import { UserAvatar } from '@clerk/nextjs';
import { FileText } from 'lucide-react';
import { cn } from '@/src/lib/utils';
import type { AttachedFile } from '@/src/features/documents/types/documentTypes';

interface UserMessageProps {
	content: string;
	attachedFiles?: AttachedFile[];
}

export default function UserMessage({
	content,
	attachedFiles,
}: UserMessageProps) {
	const hasFiles = Boolean(attachedFiles && attachedFiles.length > 0);

	return (
		<div className="flex items-end justify-end gap-2.5 py-3.5 group animate-fade-up">
			<div className="flex max-w-[78%] sm:max-w-[72%] flex-col items-end gap-1.5">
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
