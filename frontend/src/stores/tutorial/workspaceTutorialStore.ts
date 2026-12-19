import { create } from 'zustand';

const STORAGE_KEY_PREFIX = 'keystone:workspace_tutorial_v1:';

function getStorageKey(userId?: string | null): string {
	return `${STORAGE_KEY_PREFIX}${userId ?? 'anon'}`;
}

export function readTutorialSeen(userId?: string | null): boolean {
	if (typeof window === 'undefined') return true;
	try {
		return window.localStorage.getItem(getStorageKey(userId)) === 'done';
	} catch {
		return false;
	}
}

function writeTutorialSeen(userId?: string | null): void {
	if (typeof window === 'undefined') return;
	try {
		window.localStorage.setItem(getStorageKey(userId), 'done');
	} catch {
		/* Ignore quota / storage access errors */
	}
}

interface WorkspaceTutorialState {
	isOpen: boolean;
	stepIndex: number;
	shortcutsOpen: boolean;
	hydratedUserId: string | null;
	setShortcutsOpen: (open: boolean) => void;
	toggleShortcuts: () => void;
	maybeAutoStartForUser: (userId: string) => void;
	startTutorial: () => void;
	setStepIndex: (index: number) => void;
	nextStep: (totalSteps: number, userId?: string | null) => void;
	prevStep: () => void;
	closeTutorial: (userId?: string | null) => void;
}

export const useWorkspaceTutorialStore = create<WorkspaceTutorialState>(
	(set, get) => ({
		isOpen: false,
		stepIndex: 0,
		shortcutsOpen: false,
		hydratedUserId: null,

		setShortcutsOpen: (open) => set({ shortcutsOpen: open }),
		toggleShortcuts: () =>
			set((state) => ({ shortcutsOpen: !state.shortcutsOpen })),

		maybeAutoStartForUser: (userId) => {
			if (!userId) return;
			const { hydratedUserId } = get();
			if (hydratedUserId === userId) return;

			const seen = readTutorialSeen(userId);
			set({
				hydratedUserId: userId,
				isOpen: !seen,
				stepIndex: 0,
			});
		},

		startTutorial: () =>
			set({
				isOpen: true,
				stepIndex: 0,
			}),

		setStepIndex: (index) =>
			set({
				stepIndex: Math.max(0, index),
			}),

		nextStep: (totalSteps, userId) => {
			const current = get().stepIndex;
			if (current + 1 >= totalSteps) {
				writeTutorialSeen(userId ?? get().hydratedUserId);
				set({ isOpen: false, stepIndex: 0 });
				return;
			}
			set({ stepIndex: current + 1 });
		},

		prevStep: () =>
			set((state) => ({
				stepIndex: Math.max(0, state.stepIndex - 1),
			})),

		closeTutorial: (userId) => {
			writeTutorialSeen(userId ?? get().hydratedUserId);
			set({ isOpen: false, stepIndex: 0 });
		},
	}),
);
