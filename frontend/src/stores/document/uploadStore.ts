import { create } from 'zustand';
import type { UploadState } from './types';

/**
 * Zustand store holding scoped document upload state across starter, chat, and documents views.
 */
export const useUploadStore = create<UploadState>((set) => ({
	files: [],
	setFiles: (files) => set({ files }),
	addFile: (file) => set((state) => ({ files: [...state.files, file] })),
	updateFile: (id, partial) =>
		set((state) => ({
			files: state.files.map((f) => (f.id === id ? { ...f, ...partial } : f)),
		})),
	removeFile: (id) =>
		set((state) => ({
			files: state.files.filter((f) => f.id !== id),
		})),
	reconcileScope: (fromScope, toScope) =>
		set((state) => ({
			files: state.files.map((f) =>
				f.scopeKey === fromScope ? { ...f, scopeKey: toScope } : f,
			),
		})),
	clearScope: (scopeKey) =>
		set((state) => ({
			files: state.files.filter((f) => f.scopeKey !== scopeKey),
		})),
	clearFiles: () => set({ files: [] }),
}));
