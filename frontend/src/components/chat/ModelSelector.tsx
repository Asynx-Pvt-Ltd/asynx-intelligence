'use client';

import { motion } from 'framer-motion';
import { ArrowUpRight, Check, ChevronDown, Loader2, Lock } from 'lucide-react';
import Link from 'next/link';
import { type Dispatch, type SetStateAction } from 'react';
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from '@/src/components/ui/dropdown-menu';
import {
	getChatModelMeta,
	type ChatModelId,
} from '@/src/constants/chat/chatModels.constants';
import { useOrgAiAvailability } from '@/src/hooks/useOrgAiAvailability';
import { useSlowLoadingHint } from '@/src/hooks/useSlowLoadingHint';
import {
	getActiveExecutionTier,
	getCustodyMeta,
	getProviderCustodyTier,
} from '@/src/lib/custodyStatus';
import { cn } from '@/src/lib/utils';

interface ModelSelectorProps {
	value: ChatModelId;
	onChange:
		| Dispatch<SetStateAction<ChatModelId>>
		| ((nextModel: ChatModelId) => void);
	align?: 'start' | 'end';
	className?: string;
	disabled?: boolean;
}

export default function ModelSelector({
	value,
	onChange,
	align = 'end',
	className,
	disabled = false,
}: ModelSelectorProps) {
	const {
		isLoaded,
		isLoading,
		isSandbox,
		isAdmin,
		modelGroups,
		isProviderAvailable,
		config: orgConfig,
	} = useOrgAiAvailability();

	const loadingModels = isLoading && !isLoaded;
	const isSlowLoading = useSlowLoadingHint(loadingModels, 2000);
	const selected = getChatModelMeta(value, orgConfig);
	const activeCustody = isLoaded
		? getCustodyMeta(
				getActiveExecutionTier(selected.provider, orgConfig),
				isAdmin,
			)
		: null;

	return (
		<DropdownMenu>
			<DropdownMenuTrigger asChild disabled={disabled}>
				<motion.button
					type="button"
					whileTap={disabled ? undefined : { scale: 0.98 }}
					className={cn(
						'flex items-center gap-1.5 rounded-lg px-2.5 py-1',
						'text-xs font-medium text-muted-foreground',
						'hover:text-foreground hover:bg-muted/70',
						'transition-colors duration-150 cursor-pointer',
						'outline-none focus-visible:ring-1 focus-visible:ring-ring',
						'disabled:cursor-not-allowed disabled:opacity-40',
						className,
					)}
					aria-label="Select AI model"
					title={
						activeCustody
							? `${activeCustody.tooltipTitle} — ${activeCustody.tooltipBody}`
							: loadingModels
								? isSlowLoading
									? 'Waking AI workspace…'
									: 'Loading organization models…'
								: undefined
					}
				>
					{loadingModels ? (
						<Loader2 className="h-3 w-3 animate-spin text-muted-foreground/70 shrink-0" />
					) : (
						activeCustody && (
							<span
								className={cn(
									'h-1.5 w-1.5 rounded-full shrink-0',
									activeCustody.dotClassName,
								)}
							/>
						)
					)}
					<span className="max-w-[180px] truncate text-[13px] font-medium text-foreground/90">
						{selected.label}
					</span>
					<ChevronDown className="h-3.5 w-3.5 text-muted-foreground/70 shrink-0" />
				</motion.button>
			</DropdownMenuTrigger>

			<DropdownMenuContent
				align={align}
				sideOffset={8}
				className="w-72 rounded-xl border border-border bg-popover p-1.5 shadow-lg"
			>
				{loadingModels && (
					<div className="mb-1 flex items-center gap-1.5 rounded-lg bg-muted/50 px-2.5 py-1.5 text-[11px] text-muted-foreground">
						<Loader2 className="h-3 w-3 animate-spin shrink-0" />
						<span>
							{isSlowLoading
								? 'Waking AI workspace…'
								: 'Loading org models…'}
						</span>
					</div>
				)}
				{modelGroups.map((group) => {
					const groupAvailable =
						!isLoaded || isProviderAvailable(group.provider);
					const tier = getProviderCustodyTier(group.provider, orgConfig);
					const tierMeta = getCustodyMeta(tier, isAdmin);

					return (
						<div key={group.groupKey ?? group.provider} className="py-0.5">
							{group.options.length > 0 && (
								<div className="flex items-center justify-between gap-2 px-2.5 pt-1.5 pb-1">
									<span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/70">
										{group.providerLabel}
									</span>
									{isLoaded && (
										<span
											className={cn(
												'inline-flex items-center rounded border px-1.5 py-0 text-[9.5px] font-medium leading-4',
												tierMeta.badgeClassName,
											)}
										>
											{tierMeta.shortLabel}
										</span>
									)}
								</div>
							)}

							{group.options.map((model) => {
								const isSelected = model.value === selected.value;
								const optionDisabled = isLoaded && !groupAvailable;

								return (
									<DropdownMenuItem
										key={model.value}
										disabled={optionDisabled}
										onSelect={() => {
											if (!optionDisabled) {
												onChange(model.value);
											}
										}}
										className={cn(
											'flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 transition-colors',
											optionDisabled
												? 'cursor-not-allowed opacity-55'
												: 'cursor-pointer',
											isSelected && !optionDisabled
												? 'bg-primary-subtle text-foreground'
												: 'text-foreground hover:bg-accent',
										)}
									>
										<div className="min-w-0 flex-1">
											<p
												className={cn(
													'text-[13px] leading-tight truncate',
													isSelected && !optionDisabled
														? 'font-semibold text-primary'
														: 'font-medium',
												)}
											>
												{model.label}
											</p>
											<p className="mt-0.5 text-[11px] leading-snug text-muted-foreground truncate">
												{optionDisabled
													? 'Verify in Settings'
													: model.description}
											</p>
										</div>

										{optionDisabled ? (
											<Lock className="h-3.5 w-3.5 text-muted-foreground/70 shrink-0" />
										) : (
											isSelected && (
												<Check className="h-3.5 w-3.5 text-primary shrink-0" />
											)
										)}
									</DropdownMenuItem>
								);
							})}
						</div>
					);
				})}

				{isLoaded && isAdmin && (
					<div className="mt-1 border-t border-border px-2.5 pt-1.5 pb-1 flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
						<span>{isSandbox ? 'Add org keys & models' : 'Manage providers'}</span>
						<Link
							href="/settings#ai-providers"
							className="inline-flex items-center gap-0.5 font-medium text-primary hover:underline underline-offset-2 shrink-0"
						>
							<span>Settings</span>
							<ArrowUpRight className="h-3 w-3" />
						</Link>
					</div>
				)}
			</DropdownMenuContent>
		</DropdownMenu>
	);
}
