import type {
	ChatModelProvider,
} from '@/src/constants/chat/chatModels.constants';
import type { OrgAiConfigResponse } from '@/src/features/settings/types/orgAiConfig';

export type CustodyTier = 'sandbox' | 'byok' | 'private' | 'locked';

export interface CustodyMeta {
	tier: CustodyTier;
	label: string;
	shortLabel: string;
	tooltipTitle: string;
	tooltipBody: string;
	badgeClassName: string;
	dotClassName: string;
}

export function getProviderCustodyTier(
	provider: ChatModelProvider,
	config: OrgAiConfigResponse | null,
): CustodyTier {
	if (!config) return 'sandbox';
	const available = config.available_providers;

	if (provider === 'CUSTOM') {
		return available.private ? 'private' : 'locked';
	}

	if (config.is_sandbox) {
		if (provider === 'OPENAI') return available.openai ? 'sandbox' : 'locked';
		if (provider === 'ANTHROPIC') {
			return available.anthropic ? 'sandbox' : 'locked';
		}
		if (provider === 'XAI') return available.xai ? 'sandbox' : 'locked';
		return 'locked';
	}

	if (provider === 'OPENAI') return available.openai ? 'byok' : 'locked';
	if (provider === 'ANTHROPIC') return available.anthropic ? 'byok' : 'locked';
	if (provider === 'XAI') return available.xai ? 'byok' : 'locked';
	return 'locked';
}

export function getActiveExecutionTier(
	provider: ChatModelProvider,
	config: OrgAiConfigResponse | null,
): CustodyTier {
	return getProviderCustodyTier(provider, config);
}

export function getCustodyMeta(
	tier: CustodyTier,
	isAdmin: boolean,
): CustodyMeta {
	switch (tier) {
		case 'private':
			return {
				tier,
				label: 'Custom Endpoint',
				shortLabel: 'Custom',
				tooltipTitle: 'Private Server',
				tooltipBody: 'Routes directly to your verified private server.',
				badgeClassName:
					'border-primary/30 bg-primary-subtle text-primary',
				dotClassName: 'bg-primary',
			};
		case 'byok':
			return {
				tier,
				label: 'Org Keys',
				shortLabel: 'Org Keys',
				tooltipTitle: 'Organization Keys',
				tooltipBody:
					'Uses your encrypted organization keys with no shared fallback.',
				badgeClassName:
					'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
				dotClassName: 'bg-emerald-500',
			};
		case 'locked':
			return {
				tier,
				label: isAdmin ? 'Configure in Settings' : 'Admin Setup Required',
				shortLabel: 'Locked',
				tooltipTitle: 'Provider Not Configured',
				tooltipBody: isAdmin
					? 'Connect and verify credentials in Settings to enable this provider.'
					: 'Ask an administrator to configure this provider in Settings.',
				badgeClassName:
					'border-border bg-muted/60 text-muted-foreground',
				dotClassName: 'bg-muted-foreground/50',
			};
		case 'sandbox':
		default:
			return {
				tier: 'sandbox',
				label: 'Sandbox',
				shortLabel: 'Sandbox',
				tooltipTitle: 'Evaluation Plan',
				tooltipBody:
					'Shared evaluation tier. Connect organization keys or a private server for production use.',
				badgeClassName:
					'border-amber-500/35 bg-amber-500/10 text-amber-800 dark:text-amber-300',
				dotClassName: 'bg-amber-500',
			};
	}
}
