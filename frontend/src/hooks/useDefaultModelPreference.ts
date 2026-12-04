'use client';

import { useCallback, useEffect, useState } from 'react';
import {
	DEFAULT_CHAT_MODEL,
	type ChatModelId,
} from '@/src/constants/chat/chatModels.constants';
import {
	getStoredDefaultModel,
	setStoredDefaultModel,
} from '@/src/lib/modelPreferences';

/**
 * Hydration-safe hook for reading and updating the user's default chat model preference.
 */
export function useDefaultModelPreference() {
	const [defaultModel, setDefaultModel] =
		useState<ChatModelId>(DEFAULT_CHAT_MODEL);

	useEffect(() => {
		setDefaultModel(getStoredDefaultModel());
	}, []);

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
