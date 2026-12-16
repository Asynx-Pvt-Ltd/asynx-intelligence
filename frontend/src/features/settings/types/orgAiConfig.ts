export type OrgEmbeddingProvider = 'openai' | 'private';

export type OrgAiTestProviderId =
	| 'openai'
	| 'anthropic'
	| 'xai'
	| 'private'
	| 'private_embedding';

export interface SandboxUsageSummary {
	chat_used: number;
	chat_limit: number;
	pdf_used: number;
	pdf_limit: number;
	rpm_limit: number;
}

export interface AvailableProvidersSummary {
	openai: boolean;
	anthropic: boolean;
	xai: boolean;
	private: boolean;
	private_embedding: boolean;
}

export interface OrgAiConfigResponse {
	org_id: string;
	is_admin: boolean;
	is_sandbox: boolean;
	available_providers: AvailableProvidersSummary;
	has_openai_key: boolean;
	openai_api_key_masked: string | null;
	has_anthropic_key: boolean;
	anthropic_api_key_masked: string | null;
	anthropic_base_url: string | null;
	has_xai_key: boolean;
	xai_api_key_masked: string | null;
	private_llm_base_url: string | null;
	private_llm_model: string | null;
	has_private_llm_key: boolean;
	private_llm_api_key_masked: string | null;
	embedding_provider: OrgEmbeddingProvider;
	private_embedding_base_url: string | null;
	private_embedding_model: string | null;
	default_model: string | null;
	sandbox_usage: SandboxUsageSummary;
	updated_at: string | null;
}

export interface OrgAiConfigUpdateRequest {
	openai_api_key?: string | null;
	anthropic_api_key?: string | null;
	anthropic_base_url?: string | null;
	xai_api_key?: string | null;
	private_llm_base_url?: string | null;
	private_llm_model?: string | null;
	private_llm_api_key?: string | null;
	embedding_provider?: OrgEmbeddingProvider;
	private_embedding_base_url?: string | null;
	private_embedding_model?: string | null;
	default_model?: string | null;
}

export interface OrgAiTestRequest {
	provider: OrgAiTestProviderId;
	api_key?: string | null;
	base_url?: string | null;
	model?: string | null;
}

export interface OrgAiTestResponse {
	ok: boolean;
	provider: string;
	latency_ms: number;
	detail: string;
}
