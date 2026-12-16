import { create } from 'zustand';
import { getOrgAiConfig } from '@/src/features/settings/lib/orgAiConfigClient';
import type { OrgAiConfigResponse } from '@/src/features/settings/types/orgAiConfig';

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
