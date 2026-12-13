'use client';

import { CheckCircle2, Eye, EyeOff, Loader2, X, XCircle } from 'lucide-react';
import { useState } from 'react';
import type {
	OrgAiTestResponse,
	SandboxUsageSummary,
} from '@/src/features/settings/types/orgAiConfig';
import { cn } from '@/src/lib/utils';
import { Card } from './SettingsPrimitives';

export const settingsInputClass = cn(
	'h-9 w-full rounded-lg border border-border bg-background px-3 text-[13px] text-foreground',
	'placeholder:text-muted-foreground/60',
	'outline-none focus:border-primary focus:ring-2 focus:ring-primary/15',
	'transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-55',
);

export function TestConnectionButton({
	testing,
	disabled,
	onClick,
}: {
	testing: boolean;
	disabled?: boolean;
	onClick: () => void;
}) {
	return (
		<button
			type="button"
			onClick={onClick}
			disabled={testing || disabled}
			className={cn(
				'inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-2.5 cursor-pointer',
				'border border-border bg-background text-[12px] font-medium text-foreground',
				'hover:border-primary-border hover:text-primary transition-colors duration-150',
				'disabled:cursor-not-allowed disabled:opacity-50',
			)}
		>
			{testing && <Loader2 className="h-3 w-3 animate-spin" />}
			<span>{testing ? 'Testing…' : 'Test Connection'}</span>
		</button>
	);
}

export function TestResultFeedback({
	result,
}: {
	result?: OrgAiTestResponse;
}) {
	if (!result) return null;

	return (
		<div
			role="status"
			aria-live="polite"
			className={cn(
				'mt-2 flex items-center gap-1.5 text-[11.5px]',
				result.ok
					? 'text-emerald-700 dark:text-emerald-400'
					: 'text-destructive',
			)}
		>
			{result.ok ? (
				<CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
			) : (
				<XCircle className="h-3.5 w-3.5 shrink-0" />
			)}
			<span>
				{result.detail}
				{result.latency_ms > 0 ? ` · ${result.latency_ms}ms` : ''}
			</span>
		</div>
	);
}

export function MaskedSecretInput({
	id,
	label,
	description,
	value,
	onChange,
	maskedValue,
	markedForClear,
	onToggleClear,
	placeholder,
	disabled,
	rightAction,
	testResult,
	compact = false,
}: {
	id: string;
	label: string;
	description?: string;
	value: string;
	onChange: (next: string) => void;
	maskedValue: string | null;
	markedForClear: boolean;
	onToggleClear: () => void;
	placeholder: string;
	disabled?: boolean;
	rightAction?: React.ReactNode;
	testResult?: OrgAiTestResponse;
	compact?: boolean;
}) {
	const [revealed, setRevealed] = useState(false);
	const isConfigured = Boolean(maskedValue) && !markedForClear;

	return (
		<div className={compact ? undefined : 'px-5 py-4'}>
			<div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
				<div>
					<div className="flex flex-wrap items-center gap-2">
						<label
							htmlFor={id}
							className={cn(
								'font-medium text-foreground',
								compact ? 'text-[12px]' : 'text-[13px]',
							)}
						>
							{label}
						</label>
						{isConfigured && (
							<span className="inline-flex items-center rounded-md border border-border bg-muted/60 px-1.5 py-0.5 font-mono text-[10.5px] text-muted-foreground">
								{maskedValue}
							</span>
						)}
						{markedForClear && (
							<span className="inline-flex items-center rounded-md border border-destructive/30 bg-destructive/10 px-1.5 py-0.5 text-[10.5px] font-medium text-destructive">
								Will remove on save
							</span>
						)}
					</div>
					{description && (
						<p className="mt-0.5 text-[11.5px] text-muted-foreground">
							{description}
						</p>
					)}
				</div>

				{rightAction}
			</div>

			<div className="flex items-center gap-2">
				<div className="relative flex-1">
					<input
						id={id}
						type={revealed ? 'text' : 'password'}
						autoComplete="off"
						spellCheck={false}
						value={value}
						onChange={(e) => onChange(e.target.value)}
						placeholder={
							markedForClear
								? 'Enter new key or save to remove'
								: isConfigured
									? 'Configured — enter new value to rotate'
									: placeholder
						}
						disabled={disabled}
						className={cn(settingsInputClass, 'pr-9 font-mono text-[12.5px]')}
					/>
					<button
						type="button"
						onClick={() => setRevealed((prev) => !prev)}
						disabled={disabled}
						aria-label={revealed ? `Hide ${label}` : `Reveal ${label}`}
						className="absolute right-2 top-1/2 -translate-y-1/2 flex h-6 w-6 items-center justify-center rounded-md text-muted-foreground hover:text-foreground cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
					>
						{revealed ? (
							<EyeOff className="h-3.5 w-3.5" />
						) : (
							<Eye className="h-3.5 w-3.5" />
						)}
					</button>
				</div>

				{(maskedValue || markedForClear) && !value && (
					<button
						type="button"
						onClick={onToggleClear}
						disabled={disabled}
						title={markedForClear ? 'Keep existing credential' : 'Remove credential'}
						className={cn(
							'inline-flex h-9 items-center gap-1 rounded-lg border px-2.5 text-[12px] font-medium cursor-pointer transition-colors',
							'disabled:cursor-not-allowed disabled:opacity-50',
							markedForClear
								? 'border-border bg-background text-foreground hover:bg-muted'
								: 'border-border bg-background text-muted-foreground hover:border-destructive/40 hover:text-destructive',
						)}
					>
						{!markedForClear && <X className="h-3.5 w-3.5" />}
						<span>{markedForClear ? 'Undo' : 'Clear'}</span>
					</button>
				)}
			</div>

			<TestResultFeedback result={testResult} />
		</div>
	);
}

function MeterRow({
	label,
	used,
	limit,
	inactive = false,
}: {
	label: string;
	used: number;
	limit: number;
	inactive?: boolean;
}) {
	const pct = limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 0;
	const exhausted = !inactive && limit > 0 && used >= limit;

	return (
		<div className={cn('space-y-1.5', inactive && 'opacity-60')}>
			<div className="flex items-center justify-between text-[12px]">
				<span className="text-muted-foreground">{label}</span>
				<span
					className={cn(
						'font-mono font-medium tabular-nums',
						exhausted ? 'text-destructive' : 'text-foreground',
					)}
				>
					{used.toLocaleString()} / {limit.toLocaleString()}
				</span>
			</div>
			<div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
				<div
					className={cn(
						'h-full rounded-full transition-all duration-300',
						inactive
							? 'bg-muted-foreground/40'
							: exhausted
								? 'bg-destructive'
								: 'bg-primary',
					)}
					style={{ width: `${pct}%` }}
				/>
			</div>
		</div>
	);
}

export function SandboxUsageCard({
	isSandbox,
	usage,
}: {
	isSandbox: boolean;
	usage: SandboxUsageSummary;
}) {
	return (
		<Card>
			<div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-3.5">
				<div>
					<p className="text-[13px] font-medium text-foreground">
						Active Execution Tier
					</p>
					<p className="mt-0.5 text-[11.5px] text-muted-foreground">
						{isSandbox
							? 'Requests run on the managed evaluation sandbox with daily organization limits.'
							: 'Requests route directly through your organization-configured provider credentials.'}
					</p>
				</div>

				<span
					className={cn(
						'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11.5px] font-medium',
						isSandbox
							? 'border-primary-border bg-primary-subtle text-primary'
							: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
					)}
				>
					<span
						className={cn(
							'h-1.5 w-1.5 rounded-full',
							isSandbox ? 'bg-primary' : 'bg-emerald-500',
						)}
					/>
					{isSandbox
						? 'Managed Evaluation Sandbox'
						: 'Organization Credentials Active'}
				</span>
			</div>

			<div className="px-5 py-4 space-y-3">
				<div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-muted-foreground">
					<span>
						{isSandbox
							? 'Sandbox quota meters (active)'
							: 'Sandbox quota meters (inactive while BYOK is active)'}
					</span>
					{usage.rpm_limit > 0 && (
						<span className="inline-flex items-center rounded-md border border-border bg-muted/50 px-2 py-0.5 font-mono text-[11px] tabular-nums text-foreground">
							{usage.rpm_limit.toLocaleString()} RPM ceiling
						</span>
					)}
				</div>

				<div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
					<MeterRow
						label="Daily chat requests"
						used={usage.chat_used}
						limit={usage.chat_limit}
						inactive={!isSandbox}
					/>
					<MeterRow
						label="Daily PDF uploads"
						used={usage.pdf_used}
						limit={usage.pdf_limit}
						inactive={!isSandbox}
					/>
				</div>
			</div>
		</Card>
	);
}
