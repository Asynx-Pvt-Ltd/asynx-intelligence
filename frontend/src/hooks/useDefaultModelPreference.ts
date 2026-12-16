'use client';

import { useCallback, useEffect, useState } from 'react';
import {
	DEFAULT_CHAT_MODEL,
	type ChatModelId,
} from '@/src/constants/chat/chatModels.constants';
import { useOrgAiAvailability } from '@/src/hooks/useOrgAiAvailability';
import {
	getStoredDefaultModel,
	setStoredDefaultModel,
} from '@/src/lib/modelPreferences';

/**
 * Hydration-safe hook for reading and updating the user's default chat model preference,
 * automatically falling back to an available org model if the stored model is disabled.
 */
export function useDefaultModelPreference() {
	const [defaultModel, setDefaultModel] =
		useState<ChatModelId>(DEFAULT_CHAT_MODEL);
	const { isLoaded, isModelAvailable, firstAvailableModel } =
		useOrgAiAvailability();

	useEffect(() => {
		setDefaultModel(getStoredDefaultModel());
	}, []);

	useEffect(() => {
		if (!isLoaded) return;
		if (!isModelAvailable(defaultModel)) {
			setDefaultModel(firstAvailableModel);
		}
	}, [isLoaded, defaultModel, isModelAvailable, firstAvailableModel]);

	const saveDefaultModel = useCallback((model: ChatModelId) => {
		setDefaultModel(model);
		setStoredDefaultModel(model);
	}, []);

	return {
		defaultModel,
		setDefaultModel,
		saveDefaultModel,
	};
}
