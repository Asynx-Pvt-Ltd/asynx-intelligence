'use client';

import { useOrganization } from '@clerk/nextjs';
import { motion } from 'framer-motion';
import { KeyRound, RotateCcw, Settings2, ShieldAlert } from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/src/lib/utils';

interface QuotaBannerProps {
	message: string;
	onRetry?: () => void;
	canRetry?: boolean;
	retryLabel?: string;
	isAdmin?: boolean;
}

/** Returns true when an API error code represents a sandbox or quota limit. */
export function isQuotaErrorCode(code?: string): boolean {
	return Boolean(
		code && (code.startsWith('SANDBOX_') || code.startsWith('QUOTA_')),
	);
}

/**
 * Calm, actionable quota banner shown when an organization exhausts its
 * managed evaluation sandbox limits.
 */
export default function QuotaBanner({
	message,
	onRetry,
	canRetry = true,
	retryLabel = 'Retry',
	isAdmin: isAdminProp,
}: QuotaBannerProps) {
	const { membership } = useOrganization();
	const isAdmin = isAdminProp ?? membership?.role === 'org:admin';

	return (
		<motion.div
			initial={{ opacity: 0, y: 4 }}
			animate={{ opacity: 1, y: 0 }}
			transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
			role="alert"
			className="rounded-2xl border border-primary-border/60 bg-primary-subtle/45 px-4 py-3.5"
		>
			<div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
				<div className="flex items-start gap-3 min-w-0">
					<div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-primary-border/60 bg-card/90 text-primary">
						<ShieldAlert className="h-3.5 w-3.5" />
					</div>
					<div className="min-w-0 space-y-0.5">
						<p className="text-[13px] font-semibold text-foreground">
							Sandbox limit reached
						</p>
						<p className="text-[12.5px] leading-relaxed text-muted-foreground">
							{message}
						</p>
						{!isAdmin && (
							<p className="text-[11.5px] text-muted-foreground/80">
								Ask an admin to add BYOK keys.
							</p>
						)}
					</div>
				</div>

				<div className="flex flex-wrap items-center gap-2 shrink-0">
					{isAdmin ? (
						<Link
							href="/settings#ai-providers"
							className={cn(
								'inline-flex h-7.5 items-center gap-1.5 rounded-lg px-2.5',
								'bg-primary text-[12px] font-medium text-primary-foreground',
								'hover:bg-primary/90 transition-colors duration-150',
							)}
						>
							<KeyRound className="h-3.5 w-3.5" />
							<span>Add API keys</span>
						</Link>
					) : (
						<Link
							href="/settings#ai-providers"
							className={cn(
								'inline-flex h-7.5 items-center gap-1.5 rounded-lg px-2.5',
								'border border-border/70 bg-card/85 text-[12px] font-medium text-foreground',
								'hover:bg-muted transition-colors duration-150',
							)}
						>
							<Settings2 className="h-3.5 w-3.5" />
							<span>Settings</span>
						</Link>
					)}

					{onRetry && (
						<button
							type="button"
							onClick={onRetry}
							disabled={!canRetry}
							className={cn(
								'inline-flex h-7.5 items-center gap-1.5 rounded-lg px-2.5 cursor-pointer',
								'border border-border/70 bg-card/85 text-[12px] font-medium text-foreground',
								'hover:bg-muted transition-colors duration-150',
								'disabled:cursor-not-allowed disabled:opacity-50',
							)}
						>
							<RotateCcw className="h-3.5 w-3.5" />
							<span>{retryLabel}</span>
						</button>
					)}
				</div>
			</div>
		</motion.div>
	);
}
