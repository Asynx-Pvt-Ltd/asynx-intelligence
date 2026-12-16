import type {
	OrgAiConfigResponse,
	OrgAiConfigUpdateRequest,
	OrgAiTestProviderId,
	OrgAiTestRequest,
	OrgEmbeddingProvider,
} from '@/src/features/settings/types/orgAiConfig';

export interface OrgAiFormState {
	openaiApiKey: string;
	anthropicApiKey: string;
	anthropicBaseUrl: string;
	xaiApiKey: string;
	privateLlmBaseUrl: string;
	privateLlmModel: string;
	privateLlmApiKey: string;
	embeddingProvider: OrgEmbeddingProvider;
	privateEmbeddingBaseUrl: string;
	privateEmbeddingModel: string;
}

export interface ClearedSecrets {
	openai: boolean;
	anthropic: boolean;
	xai: boolean;
	privateKey: boolean;
}

export const EMPTY_ORG_AI_FORM: OrgAiFormState = {
	openaiApiKey: '',
	anthropicApiKey: '',
	anthropicBaseUrl: '',
	xaiApiKey: '',
	privateLlmBaseUrl: '',
	privateLlmModel: '',
	privateLlmApiKey: '',
	embeddingProvider: 'openai',
	privateEmbeddingBaseUrl: '',
	privateEmbeddingModel: '',
};

export const INITIAL_CLEARED_SECRETS: ClearedSecrets = {
	openai: false,
	anthropic: false,
	xai: false,
	privateKey: false,
};

export function formFromOrgAiConfig(cfg: OrgAiConfigResponse): OrgAiFormState {
	return {
		openaiApiKey: '',
		anthropicApiKey: '',
		anthropicBaseUrl: cfg.anthropic_base_url ?? '',
		xaiApiKey: '',
		privateLlmBaseUrl: cfg.private_llm_base_url ?? '',
		privateLlmModel: cfg.private_llm_model ?? '',
		privateLlmApiKey: '',
		embeddingProvider: cfg.embedding_provider,
		privateEmbeddingBaseUrl: cfg.private_embedding_base_url ?? '',
		privateEmbeddingModel: cfg.private_embedding_model ?? '',
	};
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
		form.anthropicApiKey.trim().length > 0 ||
		form.xaiApiKey.trim().length > 0 ||
		form.privateLlmApiKey.trim().length > 0 ||
		cleared.openai ||
		cleared.anthropic ||
		cleared.xai ||
		cleared.privateKey ||
		form.anthropicBaseUrl.trim() !== baseline.anthropicBaseUrl ||
		form.privateLlmBaseUrl.trim() !== baseline.privateLlmBaseUrl ||
		form.privateLlmModel.trim() !== baseline.privateLlmModel ||
		form.embeddingProvider !== baseline.embeddingProvider ||
		form.privateEmbeddingBaseUrl.trim() !== baseline.privateEmbeddingBaseUrl ||
		form.privateEmbeddingModel.trim() !== baseline.privateEmbeddingModel
	);
}

/**
 * Returns true if only one of Private Base URL or Private Model ID is entered.
 */
export function hasIncompletePrivateLlmConfig(form: OrgAiFormState): boolean {
	const hasUrl = form.privateLlmBaseUrl.trim().length > 0;
	const hasModel = form.privateLlmModel.trim().length > 0;
	return hasUrl !== hasModel;
}

/**
 * Lists modified/newly added providers that must pass Test Connection before saving.
 */
export function getModifiedProvidersRequiringVerification(
	config: OrgAiConfigResponse | null,
	form: OrgAiFormState,
): OrgAiTestProviderId[] {
	if (!config) return [];
	const pending: OrgAiTestProviderId[] = [];

	if (form.openaiApiKey.trim().length > 0) {
		pending.push('openai');
	}

	const anthropicUrlChanged =
		form.anthropicBaseUrl.trim() !== (config.anthropic_base_url ?? '') &&
		form.anthropicBaseUrl.trim().length > 0;
	if (form.anthropicApiKey.trim().length > 0 || anthropicUrlChanged) {
		pending.push('anthropic');
	}

	if (form.xaiApiKey.trim().length > 0) {
		pending.push('xai');
	}

	const privateComplete =
		form.privateLlmBaseUrl.trim().length > 0 &&
		form.privateLlmModel.trim().length > 0;
	const privateChanged =
		form.privateLlmBaseUrl.trim() !== (config.private_llm_base_url ?? '') ||
		form.privateLlmModel.trim() !== (config.private_llm_model ?? '') ||
		form.privateLlmApiKey.trim().length > 0;
	if (privateComplete && privateChanged) {
		pending.push('private');
	}

	const embChanged =
		form.embeddingProvider === 'private' &&
		(form.embeddingProvider !== config.embedding_provider ||
			form.privateEmbeddingBaseUrl.trim() !==
				(config.private_embedding_base_url ?? '') ||
			form.privateEmbeddingModel.trim() !==
				(config.private_embedding_model ?? ''));
	if (embChanged && (form.privateEmbeddingBaseUrl.trim() || privateComplete)) {
		pending.push('private_embedding');
	}

	return pending;
}

function resolveSecretField(raw: string, shouldClear: boolean): string | null {
	const trimmed = raw.trim();
	if (trimmed) return trimmed;
	return shouldClear ? '' : null;
}

export function buildOrgAiUpdatePayload(
	form: OrgAiFormState,
	cleared: ClearedSecrets,
): OrgAiConfigUpdateRequest {
	return {
		openai_api_key: resolveSecretField(form.openaiApiKey, cleared.openai),
		anthropic_api_key: resolveSecretField(
			form.anthropicApiKey,
			cleared.anthropic,
		),
		anthropic_base_url: form.anthropicBaseUrl.trim(),
		xai_api_key: resolveSecretField(form.xaiApiKey, cleared.xai),
		private_llm_base_url: form.privateLlmBaseUrl.trim(),
		private_llm_model: form.privateLlmModel.trim(),
		private_llm_api_key: resolveSecretField(
			form.privateLlmApiKey,
			cleared.privateKey,
		),
		embedding_provider: form.embeddingProvider,
		private_embedding_base_url: form.privateEmbeddingBaseUrl.trim(),
		private_embedding_model: form.privateEmbeddingModel.trim(),
	};
}

export function buildOrgAiTestPayload(
	provider: OrgAiTestProviderId,
	form: OrgAiFormState,
): OrgAiTestRequest {
	switch (provider) {
		case 'openai':
			return {
				provider,
				api_key: form.openaiApiKey.trim() || null,
			};
		case 'anthropic':
			return {
				provider,
				api_key: form.anthropicApiKey.trim() || null,
				base_url: form.anthropicBaseUrl.trim() || null,
			};
		case 'xai':
			return {
				provider,
				api_key: form.xaiApiKey.trim() || null,
			};
		case 'private':
			return {
				provider,
				api_key: form.privateLlmApiKey.trim() || null,
				base_url: form.privateLlmBaseUrl.trim() || null,
				model: form.privateLlmModel.trim() || null,
			};
		case 'private_embedding':
			return {
				provider,
				api_key: form.privateLlmApiKey.trim() || null,
				base_url:
					form.privateEmbeddingBaseUrl.trim() ||
					form.privateLlmBaseUrl.trim() ||
					null,
				model: form.privateEmbeddingModel.trim() || null,
			};
	}
}
