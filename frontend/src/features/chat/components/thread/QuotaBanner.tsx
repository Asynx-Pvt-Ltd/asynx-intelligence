'use client';

import { useOrganization } from '@clerk/nextjs';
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
		<div
			role="alert"
			className="rounded-xl border border-primary-border bg-primary-subtle/60 px-4 py-3.5"
		>
			<div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
				<div className="flex items-start gap-3 min-w-0">
					<div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-primary-border bg-card text-primary shadow-xs">
						<ShieldAlert className="h-3.5 w-3.5" />
					</div>
					<div className="min-w-0 space-y-1">
						<p className="text-[13px] font-semibold text-foreground">
							Evaluation Sandbox Limit Reached
						</p>
						<p className="text-[12.5px] leading-relaxed text-muted-foreground">
							{message}
						</p>
						{!isAdmin && (
							<p className="text-[11.5px] leading-relaxed text-muted-foreground">
								Ask an organization administrator to configure BYOK provider keys
								in Settings.
							</p>
						)}
					</div>
				</div>

				<div className="flex flex-wrap items-center gap-2 shrink-0 sm:pt-0.5">
					{isAdmin ? (
						<Link
							href="/settings#ai-providers"
							className={cn(
								'inline-flex h-7.5 items-center gap-1.5 rounded-lg px-2.5',
								'bg-primary text-[12px] font-medium text-primary-foreground shadow-xs',
								'hover:bg-primary/90 transition-colors duration-150',
							)}
						>
							<KeyRound className="h-3.5 w-3.5" />
							<span>Configure API Keys</span>
						</Link>
					) : (
						<Link
							href="/settings#ai-providers"
							className={cn(
								'inline-flex h-7.5 items-center gap-1.5 rounded-lg px-2.5',
								'border border-border bg-card text-[12px] font-medium text-foreground shadow-xs',
								'hover:bg-muted transition-colors duration-150',
							)}
						>
							<Settings2 className="h-3.5 w-3.5" />
							<span>View Quota in Settings</span>
						</Link>
					)}

					{onRetry && (
						<button
							type="button"
							onClick={onRetry}
							disabled={!canRetry}
							className={cn(
								'inline-flex h-7.5 items-center gap-1.5 rounded-lg px-2.5 cursor-pointer',
								'border border-border bg-card text-[12px] font-medium text-foreground shadow-xs',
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
		</div>
	);
}
