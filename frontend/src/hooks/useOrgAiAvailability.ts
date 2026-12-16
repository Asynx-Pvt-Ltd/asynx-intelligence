'use client';

import { useAuth, useSession } from '@clerk/nextjs';
import { useCallback, useEffect, useMemo } from 'react';
import {
	buildAvailableChatModelGroups,
	buildFlatChatModels,
	DEFAULT_CHAT_MODEL,
	type ChatModelId,
	type ChatModelProvider,
} from '@/src/constants/chat/chatModels.constants';
import type { AvailableProvidersSummary } from '@/src/features/settings/types/orgAiConfig';
import { useOrgAiConfigStore } from '@/src/stores/org/orgAiConfigStore';

const ALL_DISABLED_PROVIDERS: AvailableProvidersSummary = {
	openai: false,
	anthropic: false,
	xai: false,
	private: false,
	private_embedding: false,
};

/**
 * Exposes verified provider/model availability for the currently active Clerk
 * organization so selectors display only org-approved models or the Sandbox baseline.
 */
export function useOrgAiAvailability() {
	const { isLoaded, isSignedIn, orgId } = useAuth();
	const { isLoaded: isSessionLoaded, session } = useSession();

	const config = useOrgAiConfigStore((s) => s.config);
	const loadedOrgId = useOrgAiConfigStore((s) => s.loadedOrgId);
	const loading = useOrgAiConfigStore((s) => s.loading);
	const ensureLoaded = useOrgAiConfigStore((s) => s.ensureLoaded);

	const effectiveLoaded = isLoaded && isSessionLoaded;
	const effectiveSignedIn = Boolean(isSignedIn || session?.user?.id);

	useEffect(() => {
		if (!effectiveLoaded || !effectiveSignedIn || !orgId) return;
		if (loadedOrgId === orgId && config !== null) return;
		void ensureLoaded(orgId);
	}, [
		effectiveLoaded,
		effectiveSignedIn,
		orgId,
		loadedOrgId,
		config,
		ensureLoaded,
	]);

	const activeConfig =
		orgId && loadedOrgId === orgId ? config : null;

	const available = useMemo(
		() => activeConfig?.available_providers ?? ALL_DISABLED_PROVIDERS,
		[activeConfig],
	);

	const modelGroups = useMemo(
		() => buildAvailableChatModelGroups(activeConfig),
		[activeConfig],
	);

	const availableModels = useMemo(
		() => buildFlatChatModels(activeConfig),
		[activeConfig],
	);

	const isProviderAvailable = useCallback(
		(provider: ChatModelProvider): boolean => {
			if (!activeConfig) return false;
			if (activeConfig.is_sandbox) {
				return provider === 'OPENAI';
			}
			switch (provider) {
				case 'OPENAI':
					return available.openai;
				case 'ANTHROPIC':
					return available.anthropic;
				case 'XAI':
					return available.xai;
				case 'CUSTOM':
					return available.private;
			}
		},
		[activeConfig, available],
	);

	const isModelAvailable = useCallback(
		(modelId: ChatModelId): boolean => {
			if (!activeConfig) return false;
			return availableModels.some((m) => m.value === modelId);
		},
		[activeConfig, availableModels],
	);

	const firstAvailableModel = useMemo<ChatModelId>(() => {
		if (!activeConfig) return DEFAULT_CHAT_MODEL;
		if (
			activeConfig.default_model &&
			availableModels.some((m) => m.value === activeConfig.default_model)
		) {
			return activeConfig.default_model;
		}
		return availableModels[0]?.value ?? DEFAULT_CHAT_MODEL;
	}, [activeConfig, availableModels]);

	return {
		config: activeConfig,
		isLoaded: activeConfig !== null,
		isLoading: loading || (Boolean(orgId) && activeConfig === null),
		isSandbox: activeConfig?.is_sandbox ?? true,
		isAdmin: activeConfig?.is_admin ?? false,
		available,
		modelGroups,
		availableModels,
		isProviderAvailable,
		isModelAvailable,
		firstAvailableModel,
	};
}
