'use client';

import { ArrowUpRight, Check, Lock } from 'lucide-react';
import Link from 'next/link';
import { useDefaultModelPreference } from '@/src/hooks/useDefaultModelPreference';
import { useOrgAiAvailability } from '@/src/hooks/useOrgAiAvailability';
import {
	getCustodyMeta,
	getProviderCustodyTier,
} from '@/src/lib/custodyStatus';
import { cn } from '@/src/lib/utils';
import { Card, SectionHeader } from './SettingsPrimitives';

export default function DefaultModelSection() {
	const { defaultModel, saveDefaultModel: handleModelChange } =
		useDefaultModelPreference();
	const { isLoaded, isAdmin, modelGroups, isProviderAvailable, config } =
		useOrgAiAvailability();

	return (
		<section>
			<SectionHeader
				title="Default model"
				description="Starting model for new threads"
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
											<Link
												href="#ai-providers"
												className="inline-flex items-center gap-0.5 text-[11px] font-medium text-primary hover:underline underline-offset-2"
											>
												<span>{tierMeta.label}</span>
												<ArrowUpRight className="h-3 w-3" />
											</Link>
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
														? 'Locked — verify credentials in AI Providers above'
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
