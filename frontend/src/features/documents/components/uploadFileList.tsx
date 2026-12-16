import { AlertCircle, FileText, X } from 'lucide-react';
import CircularProgress from '@/src/components/ui/circularProgressBar';
import QuotaBanner, {
	isQuotaErrorCode,
} from '@/src/features/chat/components/thread/QuotaBanner';
import type { UploadingFile } from '@/src/features/documents/types/documentTypes';
import { cn } from '@/src/lib/utils';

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
	const quotaErrorFile = files.find(
		(item) =>
			item.status === 'error' &&
			Boolean(item.error) &&
			isQuotaErrorCode(item.errorCode),
	);
	const nonQuotaErrorFiles = files.filter(
		(item) =>
			item.status === 'error' &&
			Boolean(item.error) &&
			!isQuotaErrorCode(item.errorCode),
	);

	return (
		<div className="px-3 pt-2.5 pb-1 space-y-2">
			<div className="flex flex-wrap gap-2">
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
							{item.status === 'error' ? (
								<AlertCircle className="h-3.5 w-3.5 shrink-0 text-destructive" />
							) : (
								<FileText className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
							)}

							<span className="max-w-44 truncate font-medium">
								{displayName}
							</span>

							<CircularProgress progress={item.progress} status={item.status} />

							{onRemoveFile ? (
								<button
									type="button"
									onClick={() => onRemoveFile(item)}
									disabled={disabled}
									className="inline-flex h-4 w-4 items-center justify-center rounded-full text-muted-foreground transition hover:bg-background hover:text-foreground cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
									aria-label={`Remove ${displayName}`}
								>
									<X className="h-3 w-3" />
								</button>
							) : null}
						</div>
					);
				})}
			</div>

			{quotaErrorFile?.error && <QuotaBanner message={quotaErrorFile.error} />}

			{nonQuotaErrorFiles.length > 0 && (
				<div className="space-y-1">
					{nonQuotaErrorFiles.map((item) => {
						const displayName = item.fileName || item.file.name;
						return (
							<div
								key={`err-${item.id}`}
								role="alert"
								className="flex items-start gap-2 rounded-lg border border-destructive/25 bg-destructive/[0.06] px-3 py-2 text-[12px] text-destructive overflow-hidden"
							>
								<AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
								<span className="min-w-0 flex-1 break-words leading-snug">
									<strong className="font-medium">{displayName}:</strong>{' '}
									{item.error}
								</span>
							</div>
						);
					})}
				</div>
			)}
		</div>
	);
};

export default UploadFileList;
