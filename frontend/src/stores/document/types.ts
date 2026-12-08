import type { UploadingFile } from '@/src/features/documents/types/documentTypes';

export interface UploadState {
	files: UploadingFile[];
	setFiles: (files: UploadingFile[]) => void;
	addFile: (file: UploadingFile) => void;
	updateFile: (id: string, partial: Partial<UploadingFile>) => void;
	removeFile: (id: string) => void;
	reconcileScope: (fromScope: string, toScope: string) => void;
	clearScope: (scopeKey: string) => void;
	clearFiles: () => void;
}
