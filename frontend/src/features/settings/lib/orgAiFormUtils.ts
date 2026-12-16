import { nanoid } from 'nanoid';
import { parseOrgModelIds } from '@/src/constants/chat/chatModels.constants';
import type {
	OrgAiConfigResponse,
	OrgAiConfigUpdateRequest,
	OrgAiTestRequest,
	OrgCustomEndpointUpdateInput,
	OrgEmbeddingProvider,
} from '@/src/features/settings/types/orgAiConfig';

export interface CustomEndpointFormItem {
	id: string;
	name: string;
	baseUrl: string;
	models: string[];
	apiKey: string;
	clearedKey: boolean;
	hasSavedKey: boolean;
	apiKeyMasked: string | null;
}

export type OrgAiTestKey =
	| 'openai'
	| 'anthropic'
	| 'xai'
	| 'private_embedding'
	| `private:${string}`;

export interface OrgAiFormState {
	openaiApiKey: string;
	openaiModel: string;
	anthropicApiKey: string;
	anthropicBaseUrl: string;
	anthropicModel: string;
	xaiApiKey: string;
	xaiModel: string;
	customEndpoints: CustomEndpointFormItem[];
	embeddingProvider: OrgEmbeddingProvider;
	privateEmbeddingBaseUrl: string;
	privateEmbeddingModel: string;
}

export interface ClearedSecrets {
	openai: boolean;
	anthropic: boolean;
	xai: boolean;
}

export const EMPTY_ORG_AI_FORM: OrgAiFormState = {
	openaiApiKey: '',
	openaiModel: '',
	anthropicApiKey: '',
	anthropicBaseUrl: '',
	anthropicModel: '',
	xaiApiKey: '',
	xaiModel: '',
	customEndpoints: [],
	embeddingProvider: 'openai',
	privateEmbeddingBaseUrl: '',
	privateEmbeddingModel: '',
};

export const INITIAL_CLEARED_SECRETS: ClearedSecrets = {
	openai: false,
	anthropic: false,
	xai: false,
};

export function getCustomEndpointTestKey(
	endpointId: string,
): `private:${string}` {
	return `private:${endpointId}`;
}

export function createEmptyCustomEndpoint(): CustomEndpointFormItem {
	return {
		id: `ep-${nanoid(8)}`,
		name: '',
		baseUrl: '',
		models: [],
		apiKey: '',
		clearedKey: false,
		hasSavedKey: false,
		apiKeyMasked: null,
	};
}

function canonicalModelsString(raw?: string | null): string {
	return parseOrgModelIds(raw).join(', ');
}

export function formFromOrgAiConfig(cfg: OrgAiConfigResponse): OrgAiFormState {
	return {
		openaiApiKey: '',
		openaiModel: canonicalModelsString(cfg.openai_model),
		anthropicApiKey: '',
		anthropicBaseUrl: cfg.anthropic_base_url ?? '',
		anthropicModel: canonicalModelsString(cfg.anthropic_model),
		xaiApiKey: '',
		xaiModel: canonicalModelsString(cfg.xai_model),
		customEndpoints: (cfg.custom_endpoints ?? []).map((ep) => ({
			id: ep.id,
			name: ep.name ?? '',
			baseUrl: ep.base_url,
			models: [...ep.models],
			apiKey: '',
			clearedKey: false,
			hasSavedKey: ep.has_api_key,
			apiKeyMasked: ep.api_key_masked,
		})),
		embeddingProvider: cfg.embedding_provider,
		privateEmbeddingBaseUrl: cfg.private_embedding_base_url ?? '',
		privateEmbeddingModel: cfg.private_embedding_model ?? '',
	};
}

function areCustomEndpointsEqual(
	baseline: CustomEndpointFormItem[],
	current: CustomEndpointFormItem[],
): boolean {
	const baselineIds = new Set(baseline.map((ep) => ep.id));
	const effectiveCurrent = current.filter(
		(ep) =>
			baselineIds.has(ep.id) ||
			ep.name.trim().length > 0 ||
			ep.baseUrl.trim().length > 0 ||
			ep.models.length > 0 ||
			ep.apiKey.trim().length > 0,
	);

	if (effectiveCurrent.length !== baseline.length) return false;

	return effectiveCurrent.every((cur, idx) => {
		const base = baseline[idx];
		return (
			cur.id === base.id &&
			cur.name.trim() === base.name.trim() &&
			cur.baseUrl.trim() === base.baseUrl.trim() &&
			cur.models.join('\n') === base.models.join('\n') &&
			cur.apiKey.trim().length === 0 &&
			!cur.clearedKey
		);
	});
}

export function isOrgAiFormDirty(
	config: OrgAiConfigResponse | null,
	form: OrgAiFormState,
	cleared: ClearedSecrets,
): boolean {
	if (!config) return false;
	const baseline = formFromOrgAiConfig(config);
	return (
		form.openaiApiKey.trim().length > 0 ||
		canonicalModelsString(form.openaiModel) !== baseline.openaiModel ||
		form.anthropicApiKey.trim().length > 0 ||
		form.anthropicBaseUrl.trim() !== baseline.anthropicBaseUrl ||
		canonicalModelsString(form.anthropicModel) !== baseline.anthropicModel ||
		form.xaiApiKey.trim().length > 0 ||
		canonicalModelsString(form.xaiModel) !== baseline.xaiModel ||
		cleared.openai ||
		cleared.anthropic ||
		cleared.xai ||
		!areCustomEndpointsEqual(baseline.customEndpoints, form.customEndpoints) ||
		form.embeddingProvider !== baseline.embeddingProvider ||
		form.privateEmbeddingBaseUrl.trim() !== baseline.privateEmbeddingBaseUrl ||
		form.privateEmbeddingModel.trim() !== baseline.privateEmbeddingModel
	);
}

/**
 * Returns true if any custom endpoint row has a Base URL without models or models without a Base URL.
 */
export function hasIncompletePrivateLlmConfig(form: OrgAiFormState): boolean {
	return form.customEndpoints.some((ep) => {
		const hasUrl = ep.baseUrl.trim().length > 0;
		const hasModels = ep.models.length > 0;
		return hasUrl !== hasModels;
	});
}

/**
 * Returns model IDs that appear on more than one custom endpoint.
 */
export function getDuplicateCustomModelIds(form: OrgAiFormState): string[] {
	const seen = new Set<string>();
	const duplicates = new Set<string>();

	for (const ep of form.customEndpoints) {
		const seenInEndpoint = new Set<string>();
		for (const rawModel of ep.models) {
			const trimmed = rawModel.trim();
			if (!trimmed) continue;
			const key = trimmed.toLowerCase();
			if (seenInEndpoint.has(key)) continue;
			seenInEndpoint.add(key);

			if (seen.has(key)) {
				duplicates.add(trimmed);
			} else {
				seen.add(key);
			}
		}
	}

	return Array.from(duplicates);
}

/**
 * Lists cloud providers that have an active or newly entered API key without at least one Model ID.
 */
export function getIncompleteModelProviders(
	config: OrgAiConfigResponse | null,
	form: OrgAiFormState,
	cleared: ClearedSecrets,
): string[] {
	const missing: string[] = [];

	const hasOpenaiKey =
		form.openaiApiKey.trim().length > 0 ||
		(Boolean(config?.has_openai_key) && !cleared.openai);
	if (hasOpenaiKey && parseOrgModelIds(form.openaiModel).length === 0) {
		missing.push('OpenAI');
	}

	const hasAnthropicKey =
		form.anthropicApiKey.trim().length > 0 ||
		(Boolean(config?.has_anthropic_key) && !cleared.anthropic);
	if (hasAnthropicKey && parseOrgModelIds(form.anthropicModel).length === 0) {
		missing.push('Anthropic');
	}

	const hasXaiKey =
		form.xaiApiKey.trim().length > 0 ||
		(Boolean(config?.has_xai_key) && !cleared.xai);
	if (hasXaiKey && parseOrgModelIds(form.xaiModel).length === 0) {
		missing.push('xAI');
	}

	return missing;
}

/**
 * Lists modified/newly added providers and custom endpoints that must pass Test Connection before saving.
 */
export function getModifiedProvidersRequiringVerification(
	config: OrgAiConfigResponse | null,
	form: OrgAiFormState,
): OrgAiTestKey[] {
	if (!config) return [];
	const pending: OrgAiTestKey[] = [];

	const openaiModelCanonical = canonicalModelsString(form.openaiModel);
	const openaiModelChanged =
		openaiModelCanonical !== canonicalModelsString(config.openai_model) &&
		openaiModelCanonical.length > 0;
	if (
		form.openaiApiKey.trim().length > 0 ||
		(openaiModelChanged && config.has_openai_key)
	) {
		pending.push('openai');
	}

	const anthropicUrlChanged =
		form.anthropicBaseUrl.trim() !== (config.anthropic_base_url ?? '') &&
		form.anthropicBaseUrl.trim().length > 0;
	const anthropicModelCanonical = canonicalModelsString(form.anthropicModel);
	const anthropicModelChanged =
		anthropicModelCanonical !== canonicalModelsString(config.anthropic_model) &&
		anthropicModelCanonical.length > 0;
	if (
		form.anthropicApiKey.trim().length > 0 ||
		anthropicUrlChanged ||
		(anthropicModelChanged && config.has_anthropic_key)
	) {
		pending.push('anthropic');
	}

	const xaiModelCanonical = canonicalModelsString(form.xaiModel);
	const xaiModelChanged =
		xaiModelCanonical !== canonicalModelsString(config.xai_model) &&
		xaiModelCanonical.length > 0;
	if (
		form.xaiApiKey.trim().length > 0 ||
		(xaiModelChanged && config.has_xai_key)
	) {
		pending.push('xai');
	}

	const baselineEndpoints = config.custom_endpoints ?? [];
	for (const ep of form.customEndpoints) {
		const isComplete = ep.baseUrl.trim().length > 0 && ep.models.length > 0;
		if (!isComplete) continue;

		const prev = baselineEndpoints.find((item) => item.id === ep.id);
		const changed =
			!prev ||
			ep.baseUrl.trim() !== prev.base_url.trim() ||
			ep.models.join('\n') !== prev.models.join('\n') ||
			ep.apiKey.trim().length > 0;

		if (changed) {
			pending.push(getCustomEndpointTestKey(ep.id));
		}
	}

	const hasCompleteCustomEndpoint = form.customEndpoints.some(
		(ep) => ep.baseUrl.trim().length > 0 && ep.models.length > 0,
	);
	const embChanged =
		form.embeddingProvider === 'private' &&
		(form.embeddingProvider !== config.embedding_provider ||
			form.privateEmbeddingBaseUrl.trim() !==
				(config.private_embedding_base_url ?? '') ||
			form.privateEmbeddingModel.trim() !==
				(config.private_embedding_model ?? ''));
	if (
		embChanged &&
		(form.privateEmbeddingBaseUrl.trim() || hasCompleteCustomEndpoint)
	) {
		pending.push('private_embedding');
	}

	return pending;
}

export function formatVerificationLabel(
	key: OrgAiTestKey,
	customEndpoints: CustomEndpointFormItem[],
): string {
	switch (key) {
		case 'openai':
			return 'OpenAI';
		case 'anthropic':
			return 'Anthropic';
		case 'xai':
			return 'xAI';
		case 'private_embedding':
			return 'Embeddings';
		default: {
			if (key.startsWith('private:')) {
				const endpointId = key.slice('private:'.length);
				const idx = customEndpoints.findIndex((ep) => ep.id === endpointId);
				const ep = idx >= 0 ? customEndpoints[idx] : undefined;
				if (ep?.name.trim()) return ep.name.trim();
				return customEndpoints.length > 1 && idx >= 0
					? `Custom Endpoint #${idx + 1}`
					: 'Custom Endpoint';
			}
			return key;
		}
	}
}

function resolveSecretField(raw: string, shouldClear: boolean): string | null {
	const trimmed = raw.trim();
	if (trimmed) return trimmed;
	return shouldClear ? '' : null;
}

export function buildOrgAiUpdatePayload(
	form: OrgAiFormState,
	cleared: ClearedSecrets,
	config?: OrgAiConfigResponse | null,
): OrgAiConfigUpdateRequest {
	const customEndpoints: OrgCustomEndpointUpdateInput[] = form.customEndpoints
		.filter((ep) => ep.baseUrl.trim().length > 0 || ep.models.length > 0)
		.map((ep) => ({
			id: ep.id,
			name: ep.name.trim() || null,
			base_url: ep.baseUrl.trim(),
			models: ep.models,
			api_key: resolveSecretField(ep.apiKey, ep.clearedKey),
		}));

	const firstEndpoint = customEndpoints[0];
	const hadPrivateInConfig = Boolean(
		config?.custom_endpoints.length ||
			config?.has_private_llm_key ||
			config?.private_llm_base_url,
	);

	return {
		openai_api_key: resolveSecretField(form.openaiApiKey, cleared.openai),
		openai_model: cleared.openai
			? ''
			: canonicalModelsString(form.openaiModel),
		anthropic_api_key: resolveSecretField(
			form.anthropicApiKey,
			cleared.anthropic,
		),
		anthropic_base_url: form.anthropicBaseUrl.trim(),
		anthropic_model: cleared.anthropic
			? ''
			: canonicalModelsString(form.anthropicModel),
		xai_api_key: resolveSecretField(form.xaiApiKey, cleared.xai),
		xai_model: cleared.xai ? '' : canonicalModelsString(form.xaiModel),
		private_llm_base_url: firstEndpoint ? firstEndpoint.base_url : '',
		private_llm_model: firstEndpoint ? firstEndpoint.models.join(', ') : '',
		private_llm_api_key: firstEndpoint
			? (firstEndpoint.api_key ?? null)
			: hadPrivateInConfig
				? ''
				: null,
		custom_endpoints: customEndpoints,
		embedding_provider: form.embeddingProvider,
		private_embedding_base_url: form.privateEmbeddingBaseUrl.trim(),
		private_embedding_model: form.privateEmbeddingModel.trim(),
	};
}

export function buildOrgAiTestPayload(
	testKey: OrgAiTestKey,
	form: OrgAiFormState,
): OrgAiTestRequest {
	switch (testKey) {
		case 'openai':
			return {
				provider: 'openai',
				api_key: form.openaiApiKey.trim() || null,
				model: parseOrgModelIds(form.openaiModel)[0] ?? null,
			};
		case 'anthropic':
			return {
				provider: 'anthropic',
				api_key: form.anthropicApiKey.trim() || null,
				base_url: form.anthropicBaseUrl.trim() || null,
				model: parseOrgModelIds(form.anthropicModel)[0] ?? null,
			};
		case 'xai':
			return {
				provider: 'xai',
				api_key: form.xaiApiKey.trim() || null,
				model: parseOrgModelIds(form.xaiModel)[0] ?? null,
			};
		case 'private_embedding': {
			const firstEp = form.customEndpoints.find(
				(ep) => ep.baseUrl.trim().length > 0,
			);
			return {
				provider: 'private_embedding',
				endpoint_id:
					!form.privateEmbeddingBaseUrl.trim() && firstEp ? firstEp.id : null,
				api_key: firstEp?.apiKey.trim() || null,
				base_url:
					form.privateEmbeddingBaseUrl.trim() ||
					firstEp?.baseUrl.trim() ||
					null,
				model: form.privateEmbeddingModel.trim() || null,
			};
		}
		default: {
			const endpointId = testKey.startsWith('private:')
				? testKey.slice('private:'.length)
				: testKey;
			const ep = form.customEndpoints.find((item) => item.id === endpointId);
			return {
				provider: 'private',
				endpoint_id: endpointId,
				api_key: ep?.apiKey.trim() || null,
				base_url: ep?.baseUrl.trim() || null,
				model: ep?.models[0] ?? null,
			};
		}
	}
}
