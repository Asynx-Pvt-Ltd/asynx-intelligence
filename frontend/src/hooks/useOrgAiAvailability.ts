'use client';

import { useAuth, useSession } from '@clerk/nextjs';
import { useCallback, useEffect, useMemo } from 'react';
import {
	DEFAULT_CHAT_MODEL,
	FLAT_CHAT_MODELS,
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
 * organization so selectors can disable unconfigured models cleanly.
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

	const isProviderAvailable = useCallback(
		(provider: ChatModelProvider): boolean => {
			if (!activeConfig) return false;
			switch (provider) {
				case 'OPENAI':
					return available.openai;
				case 'ANTHROPIC':
					return available.anthropic;
				case 'PRIVATE':
					return available.private;
			}
		},
		[activeConfig, available],
	);

	const isModelAvailable = useCallback(
		(modelId: ChatModelId): boolean => {
			if (!activeConfig) return false;
			const meta = FLAT_CHAT_MODELS.find((m) => m.value === modelId);
			if (!meta) return false;
			return isProviderAvailable(meta.provider);
		},
		[activeConfig, isProviderAvailable],
	);

	const firstAvailableModel = useMemo<ChatModelId>(() => {
		if (!activeConfig) return DEFAULT_CHAT_MODEL;
		const enabled = FLAT_CHAT_MODELS.find((m) =>
			isProviderAvailable(m.provider),
		);
		return enabled ? enabled.value : DEFAULT_CHAT_MODEL;
	}, [activeConfig, isProviderAvailable]);

	return {
		config: activeConfig,
		isLoaded: activeConfig !== null,
		isLoading: loading || (Boolean(orgId) && activeConfig === null),
		isSandbox: activeConfig?.is_sandbox ?? true,
		isAdmin: activeConfig?.is_admin ?? false,
		available,
		isProviderAvailable,
		isModelAvailable,
		firstAvailableModel,
	};
}
