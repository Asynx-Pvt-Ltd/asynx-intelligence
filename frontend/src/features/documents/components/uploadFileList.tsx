import CircularProgress from '@/src/components/ui/circularProgressBar';
import type { UploadingFile } from '@/src/features/documents/types/documentTypes';
import { cn } from '@/src/lib/utils';
import { FileText, X } from 'lucide-react';

type UploadFileListProps = {
	files: UploadingFile[];
	onRemoveFile?: (file: UploadingFile) => void;
	disabled?: boolean;
};

const UploadFileList = ({
	files,
	onRemoveFile,
	disabled = false,
}: UploadFileListProps) => {
	return (
		<div className="px-3 pt-2.5 pb-1 flex flex-wrap gap-2">
			{files.map((item) => {
				const displayName = item.fileName || item.file.name;

				return (
					<div
						key={item.id}
						title={item.error ?? displayName}
						className={cn(
							'inline-flex max-w-full items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs',
							item.status === 'error'
								? 'border-destructive/40 bg-destructive/10 text-destructive'
								: 'border-border bg-muted/60 text-foreground',
						)}
					>
						<FileText className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />

						<span className="max-w-44 truncate font-medium">
							{displayName}
						</span>

						<CircularProgress progress={item.progress} status={item.status} />

						{onRemoveFile ? (
							<button
								type="button"
								onClick={() => onRemoveFile(item)}
								disabled={disabled}
								className="inline-flex h-4 w-4 items-center justify-center rounded-full text-muted-foreground transition hover:bg-background hover:text-foreground cursor-pointer"
								aria-label={`Remove ${displayName}`}
							>
								<X className="h-3 w-3" />
							</button>
						) : null}
					</div>
				);
			})}
		</div>
	);
};

export default UploadFileList;
