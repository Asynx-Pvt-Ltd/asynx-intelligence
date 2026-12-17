import { create } from 'zustand';
import {
	DEFAULT_CHAT_MODEL,
	type ChatModelId,
} from '@/src/constants/chat/chatModels.constants';
import { getStoredDefaultModel } from '@/src/lib/modelPreferences';

interface ActiveModelStoreState {
	selectedModel: ChatModelId;
	hydrated: boolean;
	setSelectedModel: (model: ChatModelId) => void;
	hydrateFromStorage: () => void;
}

export const useActiveModelStore = create<ActiveModelStoreState>((set, get) => ({
	selectedModel: DEFAULT_CHAT_MODEL,
	hydrated: false,
	setSelectedModel: (model) => set({ selectedModel: model }),
	hydrateFromStorage: () => {
		if (get().hydrated) return;
		set({
			selectedModel: getStoredDefaultModel(),
			hydrated: true,
		});
	},
}));
