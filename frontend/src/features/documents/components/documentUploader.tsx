'use client';

import { Button } from '@/src/components/ui/button';
import {
	DOCUMENT_ACCEPT,
	MAX_PDF_LABEL,
	SUPPORTED_DOCUMENT_LABEL,
} from '@/src/features/documents/lib/documentUtils';
import { cn } from '@/src/lib/utils';
import { Paperclip } from 'lucide-react';
import {
	useId,
	useRef,
	useState,
	type ChangeEvent,
	type DragEvent,
} from 'react';

export type DocumentUploaderProps = {
	onFilesSelected: (files: File[]) => void;
	accept?: string;
	multiple?: boolean;
	disabled?: boolean;
	className?: string;
};

export function DocumentUploader({
	onFilesSelected,
	accept = DOCUMENT_ACCEPT,
	multiple = true,
	disabled = false,
	className,
}: DocumentUploaderProps) {
	const inputId = useId();
	const inputRef = useRef<HTMLInputElement | null>(null);
	const [isDragging, setIsDragging] = useState(false);

	const handleFiles = (fileList: FileList | null) => {
		if (!fileList || disabled) return;

		const nextFiles = Array.from(fileList);
		if (nextFiles.length === 0) return;

		onFilesSelected(nextFiles);
	};

	const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
		handleFiles(event.target.files);
		event.target.value = '';
	};

	const openFilePicker = () => {
		if (disabled) return;
		inputRef.current?.click();
	};

	const handleDrop = (event: DragEvent<HTMLDivElement>) => {
		event.preventDefault();
		event.stopPropagation();
		setIsDragging(false);
		handleFiles(event.dataTransfer.files);
	};

	const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
		event.preventDefault();
		event.stopPropagation();
	};

	const handleDragEnter = (event: DragEvent<HTMLDivElement>) => {
		event.preventDefault();
		event.stopPropagation();
		if (!disabled) setIsDragging(true);
	};

	const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
		event.preventDefault();
		event.stopPropagation();
		if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
			setIsDragging(false);
		}
	};

	return (
		<div
			className={cn('flex flex-col gap-2', className)}
			onDrop={handleDrop}
			onDragOver={handleDragOver}
			onDragEnter={handleDragEnter}
			onDragLeave={handleDragLeave}
		>
			<input
				ref={inputRef}
				id={inputId}
				type="file"
				accept={accept}
				multiple={multiple}
				disabled={disabled}
				onChange={handleInputChange}
				className="sr-only"
				aria-hidden="true"
				tabIndex={-1}
			/>

			<div className="flex items-center gap-2">
				<Button
					type="button"
					variant="ghost"
					title={`Attach file (${SUPPORTED_DOCUMENT_LABEL} · up to ${MAX_PDF_LABEL})`}
					size="icon-sm"
					disabled={disabled}
					onClick={openFilePicker}
					aria-label="Attach file"
					className={cn(
						'h-8 w-8 rounded-lg text-muted-foreground',
						'hover:bg-muted hover:text-foreground',
						'transition-colors duration-150',
						isDragging && 'text-primary bg-primary-subtle',
					)}
				>
					<Paperclip className="h-4 w-4" />
				</Button>
			</div>
		</div>
	);
}
