'use client';

import { motion } from 'framer-motion';
import {
	ArrowUpRight,
	LockKeyhole,
	ShieldCheck,
} from 'lucide-react';
import Link from 'next/link';
import {
	getChatModelMeta,
	type ChatModelId,
} from '@/src/constants/chat/chatModels.constants';
import { useOrgAiAvailability } from '@/src/hooks/useOrgAiAvailability';
import {
	getActiveExecutionTier,
	getCustodyMeta,
} from '@/src/lib/custodyStatus';
import { cn } from '@/src/lib/utils';

interface CustodyPillProps {
	modelId?: ChatModelId | string | null;
	className?: string;
}

/**
 * Quiet ghost indicator in the navbar showing active inference custody.
 */
export function CustodyPill({ modelId, className }: CustodyPillProps) {
	const { config, isLoaded, isAdmin } = useOrgAiAvailability();
	if (!isLoaded || !config) return null;

	const meta = modelId ? getChatModelMeta(modelId, config) : null;
	const tier = meta
		? getActiveExecutionTier(meta.provider, config)
		: config.is_sandbox
			? 'sandbox'
			: config.available_providers.private &&
				  !config.available_providers.openai &&
				  !config.available_providers.anthropic
				? 'private'
				: 'byok';

	const custody = getCustodyMeta(tier, isAdmin);
	const displayText = meta
		? `${meta.label} · ${custody.shortLabel}`
		: custody.label;

	return (
		<Link
			href="/settings#ai-providers"
			title={`${custody.tooltipTitle} — ${custody.tooltipBody}`}
			className={cn(
				'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] font-medium text-muted-foreground hover:bg-muted/70 hover:text-foreground transition-colors',
				className,
			)}
		>
			<span
				className={cn('h-1.5 w-1.5 rounded-full shrink-0', custody.dotClassName)}
			/>
			<span className="truncate max-w-[200px]">{displayText}</span>
		</Link>
	);
}

interface CustodyAdvisoryBarProps {
	modelId?: ChatModelId | string | null;
	compact?: boolean;
	className?: string;
}

/**
 * Borderless inline custody status line beneath or above the composer.
 */
export function CustodyAdvisoryBar({
	modelId,
	compact = false,
	className,
}: CustodyAdvisoryBarProps) {
	const { config, isLoaded, isAdmin } = useOrgAiAvailability();
	if (!isLoaded || !config) return null;

	const meta = modelId ? getChatModelMeta(modelId, config) : null;
	const tier = meta
		? getActiveExecutionTier(meta.provider, config)
		: config.is_sandbox
			? 'sandbox'
			: 'byok';

	if (tier === 'sandbox') {
		return (
			<motion.div
				initial={{ opacity: 0 }}
				animate={{ opacity: 1 }}
				transition={{ duration: 0.2 }}
				role="status"
				className={cn(
					'flex items-center justify-center gap-2 px-2 py-0.5 text-[11.5px] text-muted-foreground/85',
					compact && 'text-[11px]',
					className,
				)}
			>
				<span className="relative flex h-1.5 w-1.5 shrink-0">
					<span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-500/60" />
					<span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-amber-500" />
				</span>
				<span className="truncate">
					Sandbox baseline · Avoid confidential PII
				</span>
				{isAdmin ? (
					<Link
						href="/settings#ai-providers"
						className="inline-flex items-center gap-0.5 font-medium text-primary hover:underline underline-offset-2 shrink-0"
					>
						<span>Add Keys</span>
						<ArrowUpRight className="h-3 w-3" />
					</Link>
				) : (
					<span className="opacity-70 shrink-0">· Admin setup</span>
				)}
			</motion.div>
		);
	}

	if (compact) return null;

	const isPrivate = tier === 'private';
	const activeCustomEndpoint = isPrivate
		? (meta
				? config.custom_endpoints.find((ep) =>
						ep.models.some((m) => m.trim() === meta.value),
					)
				: undefined) ?? config.custom_endpoints[0]
		: undefined;
	const privateLabel = activeCustomEndpoint?.name?.trim() || 'Custom Endpoint';
	const privateModel =
		meta?.label ??
		activeCustomEndpoint?.models[0] ??
		config.private_llm_model ??
		'OpenAI-Compatible';

	return (
		<motion.div
			initial={{ opacity: 0 }}
			animate={{ opacity: 1 }}
			transition={{ duration: 0.2 }}
			className={cn(
				'flex items-center justify-center gap-1.5 text-[11.5px] text-muted-foreground/85',
				className,
			)}
		>
			{isPrivate ? (
				<LockKeyhole className="h-3.5 w-3.5 text-primary shrink-0" />
			) : (
				<ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
			)}
			<span>
				{isPrivate
					? `${privateLabel} · ${privateModel}`
					: 'Org BYOK Active · Encrypted key custody'}
			</span>
		</motion.div>
	);
}
