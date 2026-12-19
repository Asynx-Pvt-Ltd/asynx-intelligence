'use client';

import { motion } from 'framer-motion';
import { FileText, Lock, Users } from 'lucide-react';
import { useEffect, useId, useState, type ChangeEvent, type DragEvent, type RefObject } from 'react';
import {
	DOCUMENT_ACCEPT,
	SUPPORTED_DOCUMENT_LABEL,
} from '@/src/features/documents/lib/documentUtils';
import type {
	Department,
	DocumentVisibility,
} from '@/src/features/documents/types/documentTypes';
import { cn } from '@/src/lib/utils';

interface VaultUploadSectionProps {
	departments: Department[];
	uploadDepartmentId: string;
	onUploadDepartmentChange: (departmentId: string) => void;
	uploadVisibility: DocumentVisibility;
	onUploadVisibilityChange: (visibility: DocumentVisibility) => void;
	isAdmin: boolean;
	maxSizeLabel: string;
	inputRef: RefObject<HTMLInputElement | null>;
	folderInputRef: RefObject<HTMLInputElement | null>;
	onFilesSelected: (files: FileList | File[]) => void;
}

export function VaultUploadSection({
	departments,
	uploadDepartmentId,
	onUploadDepartmentChange,
	uploadVisibility,
	onUploadVisibilityChange,
	isAdmin,
	maxSizeLabel,
	inputRef,
	folderInputRef,
	onFilesSelected,
}: VaultUploadSectionProps) {
	const inputId = useId();
	const folderInputId = useId();
	const [isDragging, setIsDragging] = useState(false);

	useEffect(() => {
		const el = folderInputRef.current;
		if (el) {
			el.setAttribute('webkitdirectory', '');
			el.setAttribute('directory', '');
		}
	}, [folderInputRef]);

	const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
		if (e.target.files) onFilesSelected(e.target.files);
		e.target.value = '';
	};

	const handleDrop = (e: DragEvent<HTMLDivElement>) => {
		e.preventDefault();
		setIsDragging(false);
		if (e.dataTransfer.files) onFilesSelected(e.dataTransfer.files);
	};

	return (
		<div className="space-y-3">
			<div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
				<div className="flex flex-wrap items-center gap-2">
					<label className="inline-flex items-center gap-1.5 text-muted-foreground">
						<span>Target department:</span>
						<select
							value={uploadDepartmentId}
							onChange={(e) => onUploadDepartmentChange(e.target.value)}
							aria-label="Target department for uploaded files"
							className="h-7.5 rounded-lg border border-border/70 bg-card px-2 text-[12px] text-foreground outline-none focus:border-primary/50"
						>
							<option value="">General / Unassigned</option>
							{departments.map((dept) => (
								<option key={dept.id} value={dept.id}>
									{dept.name}
								</option>
							))}
						</select>
					</label>

					<div className="inline-flex items-center rounded-lg border border-border/70 bg-card/70 p-0.5 text-[11.5px]">
						{(
							[
								{ value: 'all_members', label: 'All members', Icon: Users },
								{ value: 'admins_only', label: 'Admins only', Icon: Lock },
							] as const
						).map(({ value, label, Icon }) => {
							const disabledOption = value === 'admins_only' && !isAdmin;
							return (
								<button
									key={value}
									type="button"
									disabled={disabledOption}
									title={
										disabledOption
											? 'Admin role required to upload admin-only documents'
											: undefined
									}
									onClick={() => onUploadVisibilityChange(value)}
									className={cn(
										'inline-flex items-center gap-1 rounded-md px-2 py-1 transition-colors',
										disabledOption
											? 'opacity-45 cursor-not-allowed text-muted-foreground'
											: 'cursor-pointer',
										uploadVisibility === value
											? 'bg-primary-subtle text-primary font-medium'
											: !disabledOption &&
												'text-muted-foreground hover:text-foreground',
									)}
								>
									<Icon className="h-3 w-3" />
									<span>{label}</span>
								</button>
							);
						})}
					</div>
				</div>

				<span className="text-[11.5px] text-muted-foreground/75">
					Up to {maxSizeLabel} per file · Duplicates skipped automatically
				</span>
			</div>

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
					'group relative flex cursor-pointer flex-col items-center justify-center gap-3',
					'rounded-2xl border border-dashed px-6 py-10',
					'transition-all duration-200',
					isDragging
						? 'border-primary bg-primary-subtle/70 scale-[1.004]'
						: 'border-border/70 bg-card/45 hover:border-primary/45 hover:bg-card/85',
				)}
			>
				<input
					ref={inputRef}
					id={inputId}
					type="file"
					accept={DOCUMENT_ACCEPT}
					multiple
					onChange={handleInputChange}
					className="sr-only"
				/>
				<input
					ref={folderInputRef}
					id={folderInputId}
					type="file"
					accept={DOCUMENT_ACCEPT}
					multiple
					onChange={handleInputChange}
					className="sr-only"
				/>

				<motion.div
					animate={{ scale: isDragging ? 1.06 : 1, y: isDragging ? -2 : 0 }}
					transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
					className={cn(
						'flex h-11 w-11 items-center justify-center rounded-2xl',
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
					<p className="text-[13.5px] font-medium text-foreground">
						{isDragging
							? 'Drop files or folders to upload'
							: 'Drop files to add to your vault'}
					</p>
					<p className="text-[11.5px] text-muted-foreground/75">
						{SUPPORTED_DOCUMENT_LABEL} · Bulk &amp; folders supported
					</p>
				</div>
			</div>
		</div>
	);
}
