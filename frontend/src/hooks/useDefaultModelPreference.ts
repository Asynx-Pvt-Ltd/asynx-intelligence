'use client';

import { type SetStateAction, useCallback, useEffect } from 'react';
import type { ChatModelId } from '@/src/constants/chat/chatModels.constants';
import { updateOrgAiConfig } from '@/src/features/settings/lib/orgAiConfigClient';
import { useOrgAiAvailability } from '@/src/hooks/useOrgAiAvailability';
import { setStoredDefaultModel } from '@/src/lib/modelPreferences';
import { useActiveModelStore } from '@/src/stores/chat/activeModelStore';
import { useOrgAiConfigStore } from '@/src/stores/org/orgAiConfigStore';

/**
 * Hydration-safe hook for reading and updating the user's default chat model preference,
 * backed by shared Zustand state and automatically falling back to an available org model
 * if the stored model is disabled.
 */
export function useDefaultModelPreference() {
	const defaultModel = useActiveModelStore((s) => s.selectedModel);
	const hydrated = useActiveModelStore((s) => s.hydrated);
	const setSelectedModel = useActiveModelStore((s) => s.setSelectedModel);
	const hydrateFromStorage = useActiveModelStore((s) => s.hydrateFromStorage);

	const { config, isAdmin, isLoaded, isModelAvailable, firstAvailableModel } =
		useOrgAiAvailability();

	useEffect(() => {
		if (!hydrated) {
			hydrateFromStorage();
		}
	}, [hydrated, hydrateFromStorage]);

	useEffect(() => {
		if (!hydrated || !isLoaded) return;
		if (!isModelAvailable(defaultModel)) {
			setSelectedModel(firstAvailableModel);
		}
	}, [
		hydrated,
		isLoaded,
		defaultModel,
		isModelAvailable,
		firstAvailableModel,
		setSelectedModel,
	]);

	const setDefaultModel = useCallback(
		(next: SetStateAction<ChatModelId>) => {
			const current = useActiveModelStore.getState().selectedModel;
			const resolved = typeof next === 'function' ? next(current) : next;
			setSelectedModel(resolved);
		},
		[setSelectedModel],
	);

	const saveDefaultModel = useCallback(
		(model: ChatModelId) => {
			setSelectedModel(model);
			setStoredDefaultModel(model);
			if (isAdmin && config && !config.is_sandbox && config.org_id) {
				useOrgAiConfigStore
					.getState()
					.setConfig({ ...config, default_model: model }, config.org_id);
				void updateOrgAiConfig({ default_model: model })
					.then((updated) => {
						useOrgAiConfigStore.getState().setConfig(updated, config.org_id);
					})
					.catch(() => undefined);
			}
		},
		[setSelectedModel, isAdmin, config],
	);

	return {
		defaultModel,
		setDefaultModel,
		saveDefaultModel,
	};
}
