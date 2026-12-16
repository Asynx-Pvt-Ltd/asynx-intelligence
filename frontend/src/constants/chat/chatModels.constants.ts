import type { OrgAiConfigResponse } from '@/src/features/settings/types/orgAiConfig';

export type ChatModelProvider = 'OPENAI' | 'ANTHROPIC' | 'XAI' | 'CUSTOM';
export type ChatModelId = string;

export interface ChatModelOption {
	label: string;
	value: ChatModelId;
	description: string;
	isSandboxBaseline?: boolean;
}

export interface ChatModelGroup {
	provider: ChatModelProvider;
	groupKey?: string;
	providerLabel: string;
	options: ChatModelOption[];
}

export interface FlatChatModelOption extends ChatModelOption {
	provider: ChatModelProvider;
	providerLabel: string;
}

export const DEFAULT_CHAT_MODEL: ChatModelId = 'gpt-5-mini';

export const SANDBOX_BASELINE_MODEL: ChatModelOption = {
	label: 'GPT-5 Mini',
	value: DEFAULT_CHAT_MODEL,
	description: 'Managed baseline · Fast evaluation',
	isSandboxBaseline: true,
};

export const EVALUATION_BASELINE_NOTICE =
	'Managed GPT-5 Mini baseline · Connect your own keys & models in Settings.';

export const PROVIDER_EXTENSIBILITY_NOTICE =
	'More native providers coming soon — connect any OpenAI-compatible endpoint below.';

/**
 * Parses comma- or newline-delimited model IDs configured by an organization admin.
 */
export function parseOrgModelIds(raw?: string | null): string[] {
	if (!raw) return [];
	const seen = new Set<string>();
	const models: string[] = [];
	for (const part of raw.replace(/\n/g, ',').split(',')) {
		const trimmed = part.trim();
		if (trimmed && !seen.has(trimmed)) {
			seen.add(trimmed);
			models.push(trimmed);
		}
	}
	return models;
}

/**
 * Infers the provider lane for a dynamic or historical model ID using org config first,
 * then standard vendor prefixes.
 */
export function inferProviderFromModelId(
	modelId?: string | null,
	config?: OrgAiConfigResponse | null,
): ChatModelProvider {
	const normalized = modelId?.trim().toLowerCase() ?? '';
	if (!normalized) return 'OPENAI';

	if (config) {
		const checkMatch = (raw?: string | null) =>
			parseOrgModelIds(raw).some((m) => m.toLowerCase() === normalized);
		const matchesCustomEndpoint = (config.custom_endpoints ?? []).some(
			(ep) =>
				Boolean(ep.base_url.trim()) &&
				ep.models.some((m) => m.trim().toLowerCase() === normalized),
		);
		if (
			matchesCustomEndpoint ||
			(config.private_llm_base_url && checkMatch(config.private_llm_model))
		) {
			return 'CUSTOM';
		}
		if (config.has_openai_key && checkMatch(config.openai_model)) {
			return 'OPENAI';
		}
		if (config.has_anthropic_key && checkMatch(config.anthropic_model)) {
			return 'ANTHROPIC';
		}
		if (config.has_xai_key && checkMatch(config.xai_model)) {
			return 'XAI';
		}
	}

	if (normalized.startsWith('claude-')) return 'ANTHROPIC';
	if (normalized.startsWith('grok-')) return 'XAI';
	if (
		normalized === 'private' ||
		normalized.startsWith('private:') ||
		normalized.startsWith('mlx-community/') ||
		normalized.startsWith('llama') ||
		normalized.startsWith('qwen') ||
		normalized.startsWith('deepseek') ||
		normalized.startsWith('mistral') ||
		normalized.startsWith('gemma') ||
		normalized.startsWith('phi')
	) {
		return 'CUSTOM';
	}

	return 'OPENAI';
}

function buildOptionsForIds(
	ids: string[],
	description: string,
): ChatModelOption[] {
	return ids.map((id) => ({
		label: id,
		value: id,
		description,
	}));
}

/**
 * Builds the chat model catalog strictly from the active organization's state:
 * - Sandbox / unloaded: exposes only the managed GPT-5 Mini evaluation baseline.
 * - Org BYOK / Custom: exposes only providers and Model IDs approved by the org.
 */
export function buildAvailableChatModelGroups(
	config: OrgAiConfigResponse | null,
): ChatModelGroup[] {
	if (!config || config.is_sandbox) {
		return [
			{
				provider: 'OPENAI',
				groupKey: 'OPENAI:sandbox',
				providerLabel: 'MANAGED EVALUATION BASELINE',
				options: [SANDBOX_BASELINE_MODEL],
			},
		];
	}

	const groups: ChatModelGroup[] = [];
	const available = config.available_providers;

	if (available.openai) {
		const ids = parseOrgModelIds(config.openai_model);
		const effectiveIds = ids.length > 0 ? ids : [DEFAULT_CHAT_MODEL];
		groups.push({
			provider: 'OPENAI',
			groupKey: 'OPENAI',
			providerLabel: 'OPENAI',
			options: buildOptionsForIds(effectiveIds, 'Org OpenAI'),
		});
	}

	if (available.anthropic) {
		const ids = parseOrgModelIds(config.anthropic_model);
		if (ids.length > 0) {
			groups.push({
				provider: 'ANTHROPIC',
				groupKey: 'ANTHROPIC',
				providerLabel: 'ANTHROPIC',
				options: buildOptionsForIds(ids, 'Org Anthropic'),
			});
		}
	}

	if (available.xai) {
		const ids = parseOrgModelIds(config.xai_model);
		if (ids.length > 0) {
			groups.push({
				provider: 'XAI',
				groupKey: 'XAI',
				providerLabel: 'XAI',
				options: buildOptionsForIds(ids, 'Org xAI'),
			});
		}
	}

	if (available.private) {
		const seenCustomModels = new Set<string>();
		const endpoints = config.custom_endpoints ?? [];
		if (endpoints.length > 0) {
			for (const ep of endpoints) {
				if (!ep.base_url.trim()) continue;
				const uniqueModels: string[] = [];
				for (const rawModel of ep.models) {
					const trimmed = rawModel.trim();
					if (!trimmed || seenCustomModels.has(trimmed)) continue;
					seenCustomModels.add(trimmed);
					uniqueModels.push(trimmed);
				}
				if (uniqueModels.length > 0) {
					const label = ep.name?.trim() || 'CUSTOM ENDPOINT';
					groups.push({
						provider: 'CUSTOM',
						groupKey: `CUSTOM:${ep.id}`,
						providerLabel: label,
						options: buildOptionsForIds(
							uniqueModels,
							ep.name?.trim()
								? `${ep.name.trim()} · OpenAI-compatible`
								: 'OpenAI-compatible endpoint',
						),
					});
				}
			}
		} else {
			const ids = parseOrgModelIds(config.private_llm_model);
			if (ids.length > 0) {
				groups.push({
					provider: 'CUSTOM',
					groupKey: 'CUSTOM:default',
					providerLabel: 'CUSTOM ENDPOINT',
					options: buildOptionsForIds(ids, 'OpenAI-compatible endpoint'),
				});
			}
		}
	}

	if (groups.length === 0) {
		groups.push({
			provider: 'OPENAI',
			groupKey: 'OPENAI:fallback',
			providerLabel: 'OPENAI',
			options: [
				{
					label: DEFAULT_CHAT_MODEL,
					value: DEFAULT_CHAT_MODEL,
					description:
						'Default fallback · Add approved Model IDs in Settings',
				},
			],
		});
	}

	return groups;
}

/**
 * Flattens `buildAvailableChatModelGroups` into a single ordered array of options.
 */
export function buildFlatChatModels(
	config: OrgAiConfigResponse | null,
): FlatChatModelOption[] {
	return buildAvailableChatModelGroups(config).flatMap((group) =>
		group.options.map((option) => ({
			provider: group.provider,
			providerLabel: group.providerLabel,
			...option,
		})),
	);
}

/**
 * Returns display and provider metadata for any model ID (configured or historical).
 */
export function getChatModelMeta(
	modelId?: string | null,
	config?: OrgAiConfigResponse | null,
): FlatChatModelOption {
	const flat = buildFlatChatModels(config ?? null);
	if (!modelId || !modelId.trim()) {
		return flat[0];
	}

	const trimmed = modelId.trim();
	const exactMatch = flat.find((m) => m.value === trimmed);
	if (exactMatch) return exactMatch;

	const matchedEndpoint = (config?.custom_endpoints ?? []).find((ep) =>
		ep.models.some((m) => m.trim() === trimmed),
	);
	if (matchedEndpoint) {
		return {
			provider: 'CUSTOM',
			providerLabel: matchedEndpoint.name?.trim() || 'CUSTOM ENDPOINT',
			label: trimmed,
			value: trimmed,
			description: matchedEndpoint.name?.trim()
				? `${matchedEndpoint.name.trim()} · OpenAI-compatible`
				: 'OpenAI-compatible endpoint',
		};
	}

	if (trimmed === 'private:default') {
		const firstEp = (config?.custom_endpoints ?? []).find(
			(ep) => ep.models.length > 0,
		);
		const firstPrivate =
			firstEp?.models[0] ?? parseOrgModelIds(config?.private_llm_model)[0];
		if (firstPrivate) {
			return {
				provider: 'CUSTOM',
				providerLabel: firstEp?.name?.trim() || 'CUSTOM / PRIVATE ENDPOINT',
				label: firstPrivate,
				value: firstPrivate,
				description: 'Self-hosted or OpenAI-compatible endpoint',
			};
		}
	}

	const inferredProvider = inferProviderFromModelId(trimmed, config);
	const providerLabels: Record<ChatModelProvider, string> = {
		OPENAI: 'OPENAI',
		ANTHROPIC: 'ANTHROPIC (CLAUDE)',
		XAI: 'XAI (GROK)',
		CUSTOM: 'CUSTOM / PRIVATE ENDPOINT',
	};

	return {
		provider: inferredProvider,
		providerLabel: providerLabels[inferredProvider],
		label: trimmed,
		value: trimmed,
		description: 'Organization-configured or historical model',
	};
}
