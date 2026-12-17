'use client';

import { ArrowUpRight, Check, Loader2, Lock } from 'lucide-react';
import Link from 'next/link';
import { useDefaultModelPreference } from '@/src/hooks/useDefaultModelPreference';
import { useOrgAiAvailability } from '@/src/hooks/useOrgAiAvailability';
import { useSlowLoadingHint } from '@/src/hooks/useSlowLoadingHint';
import {
	getCustodyMeta,
	getProviderCustodyTier,
} from '@/src/lib/custodyStatus';
import { cn } from '@/src/lib/utils';
import { Card, SectionHeader } from './SettingsPrimitives';

interface DefaultModelSectionProps {
	onNavigateTab?: (tab: 'execution-tier' | 'openai') => void;
}

export default function DefaultModelSection({
	onNavigateTab,
}: DefaultModelSectionProps = {}) {
	const { defaultModel, saveDefaultModel: handleModelChange } =
		useDefaultModelPreference();
	const {
		isLoaded,
		isLoading,
		isAdmin,
		modelGroups,
		isProviderAvailable,
		config,
	} = useOrgAiAvailability();
	const isSlowLoading = useSlowLoadingHint(isLoading && !isLoaded, 2000);

	return (
		<section>
			<SectionHeader
				title="Default model"
				description="Starting model for new threads"
				rightSlot={
					isLoading && !isLoaded ? (
						<span className="inline-flex items-center gap-1.5 text-[11.5px] text-muted-foreground">
							<Loader2 className="h-3 w-3 animate-spin text-primary shrink-0" />
							<span>
								{isSlowLoading ? 'Waking AI workspace…' : 'Syncing models…'}
							</span>
						</span>
					) : undefined
				}
			/>
			<Card>
				<div className="divide-y divide-border">
					{modelGroups.map((group) => {
						const groupAvailable =
							!isLoaded || isProviderAvailable(group.provider);
						const tier = getProviderCustodyTier(group.provider, config);
						const tierMeta = getCustodyMeta(tier, isAdmin);

						return (
							<div key={group.groupKey ?? group.provider}>
								<div className="flex items-center justify-between gap-2 px-5 pt-3.5 pb-1.5">
									<span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/70">
										{group.providerLabel}
									</span>
									{isLoaded &&
										(!groupAvailable ? (
											onNavigateTab ? (
												<button
													type="button"
													onClick={() =>
														onNavigateTab(
															isAdmin && group.provider === 'OPENAI'
																? 'openai'
																: 'execution-tier',
														)
													}
													className="inline-flex items-center gap-0.5 text-[11px] font-medium text-primary hover:underline underline-offset-2 cursor-pointer"
												>
													<span>{tierMeta.label}</span>
													<ArrowUpRight className="h-3 w-3" />
												</button>
											) : (
												<Link
													href="#ai-providers"
													className="inline-flex items-center gap-0.5 text-[11px] font-medium text-primary hover:underline underline-offset-2"
												>
													<span>{tierMeta.label}</span>
													<ArrowUpRight className="h-3 w-3" />
												</Link>
											)
										) : (
											<span
												className={cn(
													'inline-flex items-center rounded border px-1.5 py-0 text-[10px] font-medium leading-4',
													tierMeta.badgeClassName,
												)}
											>
												{tierMeta.label}
											</span>
										))}
								</div>
								{group.options.map((option) => {
									const optionDisabled = isLoaded && !groupAvailable;
									const active =
										defaultModel === option.value && !optionDisabled;

									return (
										<button
											key={option.value}
											type="button"
											disabled={optionDisabled}
											onClick={() => {
												if (!optionDisabled) {
													handleModelChange(option.value);
												}
											}}
											className={cn(
												'flex w-full items-center justify-between gap-4 px-5 py-3 text-left transition-colors duration-100',
												optionDisabled
													? 'cursor-not-allowed opacity-55'
													: 'cursor-pointer',
												active
													? 'bg-primary-subtle'
													: !optionDisabled && 'hover:bg-muted/40',
											)}
										>
											<div className="min-w-0">
												<p
													className={cn(
														'text-[13px] font-medium',
														active ? 'text-primary' : 'text-foreground',
													)}
												>
													{option.label}
												</p>
												<p className="mt-0.5 text-[11.5px] text-muted-foreground">
													{optionDisabled
														? 'Locked — verify credentials in AI Providers'
														: option.description}
												</p>
											</div>
											{optionDisabled ? (
												<Lock className="h-4 w-4 text-muted-foreground/70 shrink-0" />
											) : (
												active && (
													<Check className="h-4 w-4 text-primary shrink-0" />
												)
											)}
										</button>
									);
								})}
							</div>
						);
					})}
				</div>
			</Card>
		</section>
	);
}
