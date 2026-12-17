import { parseOrgModelIds } from '@/src/constants/chat/chatModels.constants';
import type {
	AvailableProvidersSummary,
	OrgAiConfigResponse,
	OrgAiConfigUpdateRequest,
	OrgAiTestRequest,
	OrgAiTestResponse,
	OrgCustomEndpoint,
	OrgEmbeddingProvider,
	OrgEndpointModelsRequest,
	OrgEndpointModelsResponse,
	SandboxUsageSummary,
} from '@/src/features/settings/types/orgAiConfig';
import { toApiError } from '@/src/lib/apiError';

const ORG_AI_CONFIG_ENDPOINT = '/api/org/ai-config';
const ORG_AI_CONFIG_TEST_ENDPOINT = '/api/org/ai-config/test';
const ORG_AI_CONFIG_MODELS_ENDPOINT = '/api/org/ai-config/models';

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null;
}

function readOptionalString(value: unknown): string | null {
	return typeof value === 'string' && value.trim() ? value.trim() : null;
}

function readBoolean(value: unknown, fallback: boolean): boolean {
	return typeof value === 'boolean' ? value : fallback;
}

function readNumber(value: unknown, fallback: number): number {
	return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

async function parseJsonBody(res: Response): Promise<unknown> {
	const raw = await res.text().catch(() => '');
	if (!raw) return null;
	try {
		return JSON.parse(raw) as unknown;
	} catch {
		return raw;
	}
}

async function parseErrorResponse(res: Response, fallback: string): Promise<Error> {
	const payload = await parseJsonBody(res);
	return toApiError(res.status, payload, fallback, res.headers.get('retry-after'));
}

function normalizeSandboxUsage(raw: unknown): SandboxUsageSummary {
	const record = isRecord(raw) ? raw : {};
	return {
		chat_used: readNumber(record.chat_used, 0),
		chat_limit: readNumber(record.chat_limit, 0),
		pdf_used: readNumber(record.pdf_used, 0),
		pdf_limit: readNumber(record.pdf_limit, 0),
		rpm_limit: readNumber(record.rpm_limit, 0),
	};
}

function normalizeAvailableProviders(
	raw: unknown,
	fallback: AvailableProvidersSummary,
): AvailableProvidersSummary {
	const record = isRecord(raw) ? raw : {};
	return {
		openai: readBoolean(record.openai, fallback.openai),
		anthropic: readBoolean(record.anthropic, fallback.anthropic),
		xai: readBoolean(record.xai, fallback.xai),
		private: readBoolean(record.private, fallback.private),
		private_embedding: readBoolean(
			record.private_embedding,
			fallback.private_embedding,
		),
	};
}

function normalizeModelList(raw: unknown): string[] {
	if (typeof raw === 'string') return parseOrgModelIds(raw);
	if (!Array.isArray(raw)) return [];
	const seen = new Set<string>();
	const models: string[] = [];
	for (const item of raw) {
		if (typeof item !== 'string') continue;
		for (const parsed of parseOrgModelIds(item)) {
			if (!seen.has(parsed)) {
				seen.add(parsed);
				models.push(parsed);
			}
		}
	}
	return models;
}

function normalizeCustomEndpoints(
	raw: unknown,
	legacy: {
		baseUrl: string | null;
		model: string | null;
		hasApiKey: boolean;
		apiKeyMasked: string | null;
	},
): OrgCustomEndpoint[] {
	const endpoints: OrgCustomEndpoint[] = [];
	if (Array.isArray(raw)) {
		raw.forEach((entry, idx) => {
			if (!isRecord(entry)) return;
			const baseUrl = readOptionalString(entry.base_url) ?? '';
			const models = normalizeModelList(entry.models);
			if (!baseUrl && models.length === 0) return;
			const apiKeyMasked = readOptionalString(entry.api_key_masked);
			endpoints.push({
				id: readOptionalString(entry.id) ?? `endpoint-${idx + 1}`,
				name: readOptionalString(entry.name),
				base_url: baseUrl,
				models,
				has_api_key: readBoolean(entry.has_api_key, Boolean(apiKeyMasked)),
				api_key_masked: apiKeyMasked,
			});
		});
	}

	if (endpoints.length === 0 && (legacy.baseUrl || legacy.model)) {
		endpoints.push({
			id: 'default',
			name: 'Custom Endpoint',
			base_url: legacy.baseUrl ?? '',
			models: parseOrgModelIds(legacy.model),
			has_api_key: legacy.hasApiKey,
			api_key_masked: legacy.apiKeyMasked,
		});
	}

	return endpoints;
}

function normalizeConfigResponse(raw: unknown): OrgAiConfigResponse {
	const r = isRecord(raw) ? raw : {};
	const openaiMasked = readOptionalString(r.openai_api_key_masked);
	const anthropicMasked = readOptionalString(r.anthropic_api_key_masked);
	const xaiMasked = readOptionalString(r.xai_api_key_masked);
	const privateBaseUrl = readOptionalString(r.private_llm_base_url);
	const privateModel = readOptionalString(r.private_llm_model);
	const privateApiKeyMasked = readOptionalString(r.private_llm_api_key_masked);

	const hasOpenaiKey = readBoolean(r.has_openai_key, Boolean(openaiMasked));
	const hasAnthropicKey = readBoolean(
		r.has_anthropic_key,
		Boolean(anthropicMasked),
	);
	const hasXaiKey = readBoolean(r.has_xai_key, Boolean(xaiMasked));
	const hasPrivateLlmKey = readBoolean(
		r.has_private_llm_key,
		Boolean(privateApiKeyMasked),
	);

	const customEndpoints = normalizeCustomEndpoints(r.custom_endpoints, {
		baseUrl: privateBaseUrl,
		model: privateModel,
		hasApiKey: hasPrivateLlmKey,
		apiKeyMasked: privateApiKeyMasked,
	});

	const hasPrivateEndpoint =
		customEndpoints.some((ep) => Boolean(ep.base_url && ep.models.length > 0)) ||
		Boolean(privateBaseUrl && privateModel);

	const isSandbox = readBoolean(
		r.is_sandbox,
		!(hasOpenaiKey || hasAnthropicKey || hasXaiKey || hasPrivateEndpoint),
	);

	const embeddingProvider: OrgEmbeddingProvider =
		r.embedding_provider === 'private' ? 'private' : 'openai';

	const availableProviders = normalizeAvailableProviders(
		r.available_providers,
		{
			openai: hasOpenaiKey,
			anthropic: hasAnthropicKey,
			xai: hasXaiKey,
			private: hasPrivateEndpoint,
			private_embedding: embeddingProvider === 'private',
		},
	);

	return {
		org_id: readOptionalString(r.org_id) ?? '',
		is_admin: readBoolean(r.is_admin, false),
		is_sandbox: isSandbox,
		available_providers: availableProviders,
		has_openai_key: hasOpenaiKey,
		openai_api_key_masked: openaiMasked,
		openai_model: readOptionalString(r.openai_model),
		has_anthropic_key: hasAnthropicKey,
		anthropic_api_key_masked: anthropicMasked,
		anthropic_base_url: readOptionalString(r.anthropic_base_url),
		anthropic_model: readOptionalString(r.anthropic_model),
		has_xai_key: hasXaiKey,
		xai_api_key_masked: xaiMasked,
		xai_model: readOptionalString(r.xai_model),
		private_llm_base_url: privateBaseUrl,
		private_llm_model: privateModel,
		has_private_llm_key: hasPrivateLlmKey,
		private_llm_api_key_masked: privateApiKeyMasked,
		custom_endpoints: customEndpoints,
		embedding_provider: embeddingProvider,
		private_embedding_base_url: readOptionalString(r.private_embedding_base_url),
		private_embedding_model: readOptionalString(r.private_embedding_model),
		default_model: readOptionalString(r.default_model),
		sandbox_usage: normalizeSandboxUsage(r.sandbox_usage),
		updated_at: readOptionalString(r.updated_at),
	};
}

/** Fetches the active organization's AI provider configuration and sandbox usage. */
export async function getOrgAiConfig(): Promise<OrgAiConfigResponse> {
	const res = await fetch(ORG_AI_CONFIG_ENDPOINT, {
		method: 'GET',
		cache: 'no-store',
	});

	if (!res.ok) {
		throw await parseErrorResponse(
			res,
			'Failed to load organization AI configuration.',
		);
	}

	const data = (await res.json()) as unknown;
	return normalizeConfigResponse(data);
}

/** Updates BYOK keys, private endpoint fields, and embedding provider for the organization. */
export async function updateOrgAiConfig(
	payload: OrgAiConfigUpdateRequest,
): Promise<OrgAiConfigResponse> {
	const res = await fetch(ORG_AI_CONFIG_ENDPOINT, {
		method: 'PUT',
		headers: {
			'Content-Type': 'application/json',
		},
		body: JSON.stringify(payload),
	});

	if (!res.ok) {
		throw await parseErrorResponse(
			res,
			'Failed to save organization AI configuration.',
		);
	}

	const data = (await res.json()) as unknown;
	return normalizeConfigResponse(data);
}

/** Clears organization AI credentials and reverts the tenant to the managed sandbox. */
export async function resetOrgAiConfig(): Promise<OrgAiConfigResponse> {
	const res = await fetch(ORG_AI_CONFIG_ENDPOINT, {
		method: 'DELETE',
	});

	if (!res.ok) {
		throw await parseErrorResponse(
			res,
			'Failed to revert organization to sandbox.',
		);
	}

	const data = await parseJsonBody(res);
	if (!isRecord(data) || !isRecord(data.sandbox_usage)) {
		return getOrgAiConfig();
	}

	return normalizeConfigResponse(data);
}

/** Validates connectivity for a specific AI provider or self-hosted endpoint. */
export async function testOrgAiConfig(
	payload: OrgAiTestRequest,
): Promise<OrgAiTestResponse> {
	const res = await fetch(ORG_AI_CONFIG_TEST_ENDPOINT, {
		method: 'POST',
		headers: {
			'Content-Type': 'application/json',
		},
		body: JSON.stringify(payload),
	});

	if (!res.ok) {
		throw await parseErrorResponse(res, 'Connection test failed.');
	}

	const raw = (await res.json()) as unknown;
	const r = isRecord(raw) ? raw : {};
	const ok = readBoolean(r.ok, true);
	return {
		ok,
		provider: readOptionalString(r.provider) ?? payload.provider,
		latency_ms: readNumber(r.latency_ms, 0),
		detail:
			readOptionalString(r.message) ??
			readOptionalString(r.detail) ??
			(ok ? 'Connection verified.' : 'Connection check failed.'),
	};
}

/** Auto-queries /models on a custom/private endpoint to populate selectable models. */
export async function discoverEndpointModels(
	payload: OrgEndpointModelsRequest,
): Promise<OrgEndpointModelsResponse> {
	const res = await fetch(ORG_AI_CONFIG_MODELS_ENDPOINT, {
		method: 'POST',
		headers: {
			'Content-Type': 'application/json',
		},
		body: JSON.stringify(payload),
	});

	if (!res.ok) {
		throw await parseErrorResponse(res, 'Failed to query available models.');
	}

	const raw = (await res.json()) as unknown;
	const r = isRecord(raw) ? raw : {};
	const ok = readBoolean(r.ok, false);
	const models = normalizeModelList(r.models);
	return {
		ok,
		models,
		latency_ms: readNumber(r.latency_ms, 0),
		message:
			readOptionalString(r.message) ??
			(ok ? `Found ${models.length} model(s).` : 'Could not list models from endpoint.'),
	};
}
