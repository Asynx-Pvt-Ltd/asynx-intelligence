import {
	DEFAULT_CHAT_MODEL,
	FLAT_CHAT_MODELS,
	type ChatModelId,
} from '@/src/constants/chat/chatModels.constants';

const STORAGE_KEY = 'asynx-default-model';
const LEGACY_STORAGE_KEY = 'vela-default-model';

/**
 * Type guard verifying a string is one of the configured chat model IDs.
 */
export function isValidChatModelId(value: string | null | undefined): value is ChatModelId {
	if (!value) return false;
	return FLAT_CHAT_MODELS.some((m) => m.value === value);
}

/**
 * Reads the persisted default model from localStorage, migrating legacy
 * `'vela-default-model'` entries automatically if present.
 */
export function getStoredDefaultModel(): ChatModelId {
	if (typeof window === 'undefined') return DEFAULT_CHAT_MODEL;

	try {
		const current = window.localStorage.getItem(STORAGE_KEY);
		if (isValidChatModelId(current)) return current;

		const legacy = window.localStorage.getItem(LEGACY_STORAGE_KEY);
		if (isValidChatModelId(legacy)) {
			window.localStorage.setItem(STORAGE_KEY, legacy);
			window.localStorage.removeItem(LEGACY_STORAGE_KEY);
			return legacy;
		}
	} catch {
		return DEFAULT_CHAT_MODEL;
	}

	return DEFAULT_CHAT_MODEL;
}

/**
 * Persists the default chat model preference to localStorage.
 */
export function setStoredDefaultModel(model: ChatModelId): void {
	if (typeof window === 'undefined') return;
	try {
		window.localStorage.setItem(STORAGE_KEY, model);
		window.localStorage.removeItem(LEGACY_STORAGE_KEY);
	} catch {
		/* ignore storage quota or privacy mode errors */
	}
}
