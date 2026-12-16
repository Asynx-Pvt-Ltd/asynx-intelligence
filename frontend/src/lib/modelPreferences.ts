import {
	buildFlatChatModels,
	DEFAULT_CHAT_MODEL,
	type ChatModelId,
} from '@/src/constants/chat/chatModels.constants';
import type { OrgAiConfigResponse } from '@/src/features/settings/types/orgAiConfig';

const STORAGE_KEY = 'asynx-default-model';
const LEGACY_STORAGE_KEY = 'vela-default-model';
const RETIRED_MODEL_IDS = new Set(['gpt-5.1', 'private:default']);

/**
 * Type guard verifying a string is a valid non-retired chat model ID.
 * When `config` is provided, verifies the model is enabled in the org's catalog.
 */
export function isValidChatModelId(
	value: string | null | undefined,
	config?: OrgAiConfigResponse | null,
): value is ChatModelId {
	if (!value) return false;
	const trimmed = value.trim();
	if (!trimmed || trimmed.length > 160 || RETIRED_MODEL_IDS.has(trimmed)) {
		return false;
	}
	if (config) {
		return buildFlatChatModels(config).some((m) => m.value === trimmed);
	}
	return true;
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
