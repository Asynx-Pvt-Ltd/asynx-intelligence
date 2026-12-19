import { create } from 'zustand';
import {
	buildFlatChatModels,
	DEFAULT_CHAT_MODEL,
	type ChatModelId,
} from '@/src/constants/chat/chatModels.constants';
import { getOrgAiConfig } from '@/src/features/settings/lib/orgAiConfigClient';
import type { OrgAiConfigResponse } from '@/src/features/settings/types/orgAiConfig';
import { useActiveModelStore } from '@/src/stores/chat/activeModelStore';

interface OrgAiConfigState {
	config: OrgAiConfigResponse | null;
	loadedOrgId: string | null;
	loading: boolean;
	error: string | null;
	setConfig: (config: OrgAiConfigResponse, orgId?: string | null) => void;
	ensureLoaded: (orgId: string) => Promise<void>;
	reset: () => void;
}

let inflightOrgId: string | null = null;
let inflightPromise: Promise<void> | null = null;

export const useOrgAiConfigStore = create<OrgAiConfigState>((set, get) => ({
	config: null,
	loadedOrgId: null,
	loading: false,
	error: null,

	setConfig: (config, orgId) =>
		set({
			config,
			loadedOrgId: orgId ?? (config.org_id || get().loadedOrgId),
			loading: false,
			error: null,
		}),

	ensureLoaded: async (orgId: string) => {
		if (!orgId) return;
		const state = get();
		if (state.loadedOrgId === orgId && state.config !== null) {
			return;
		}
		if (inflightOrgId === orgId && inflightPromise) {
			return inflightPromise;
		}

		inflightOrgId = orgId;
		set({
			loading: true,
			error: null,
			...(state.loadedOrgId !== orgId ? { config: null, loadedOrgId: null } : {}),
		});

		const task = getOrgAiConfig()
			.then((data) => {
				if (inflightOrgId === orgId) {
					set({
						config: data,
						loadedOrgId: orgId,
						loading: false,
						error: null,
					});
				}
			})
			.catch((err) => {
				if (inflightOrgId === orgId) {
					set({
						loading: false,
						error:
							err instanceof Error
								? err.message
								: 'Unable to load organization AI configuration.',
					});
				}
			})
			.finally(() => {
				if (inflightOrgId === orgId) {
					inflightOrgId = null;
					inflightPromise = null;
				}
			});

		inflightPromise = task;
		return task;
	},

	reset: () => {
		inflightOrgId = null;
		inflightPromise = null;
		set({
			config: null,
			loadedOrgId: null,
			loading: false,
			error: null,
		});
	},
}));

/**
 * Picks a valid chat model against `config`, favoring `preferredModel`,
 * then `config.default_model`, then the first available configured model.
 */
export function reconcileActiveModelWithConfig(
	config: OrgAiConfigResponse,
	preferredModel?: string | null,
): ChatModelId {
	const availableModels = buildFlatChatModels(config);
	const candidate =
		preferredModel ?? useActiveModelStore.getState().selectedModel;

	let resolved: ChatModelId;
	if (candidate && availableModels.some((m) => m.value === candidate)) {
		resolved = candidate;
	} else if (
		config.default_model &&
		availableModels.some((m) => m.value === config.default_model)
	) {
		resolved = config.default_model;
	} else {
		resolved = availableModels[0]?.value ?? DEFAULT_CHAT_MODEL;
	}

	if (useActiveModelStore.getState().selectedModel !== resolved) {
		useActiveModelStore.getState().setSelectedModel(resolved);
	}
	return resolved;
}

/**
 * Ensures the active organization's AI config is loaded before dispatching chat
 * inference or opening a chat thread, preventing stale `gpt-5-mini` 404 requests.
 */
export async function resolveOrgChatModel(
	orgId: string | null | undefined,
	preferredModel?: string | null,
): Promise<ChatModelId> {
	if (orgId) {
		await useOrgAiConfigStore.getState().ensureLoaded(orgId);
	}
	const { config, loadedOrgId } = useOrgAiConfigStore.getState();
	if (config && (!orgId || loadedOrgId === orgId)) {
		return reconcileActiveModelWithConfig(config, preferredModel);
	}
	return preferredModel?.trim() || DEFAULT_CHAT_MODEL;
}
