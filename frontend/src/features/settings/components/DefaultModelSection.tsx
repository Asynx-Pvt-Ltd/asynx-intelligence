'use client';

import { ArrowUpRight, Check, Lock } from 'lucide-react';
import Link from 'next/link';
import { CHAT_MODELS } from '@/src/constants/chat/chatModels.constants';
import { useDefaultModelPreference } from '@/src/hooks/useDefaultModelPreference';
import { useOrgAiAvailability } from '@/src/hooks/useOrgAiAvailability';
import { cn } from '@/src/lib/utils';
import { Card, SectionHeader } from './SettingsPrimitives';

export default function DefaultModelSection() {
	const { defaultModel, saveDefaultModel: handleModelChange } =
		useDefaultModelPreference();
	const { isLoaded, isProviderAvailable, config } = useOrgAiAvailability();

	return (
		<section>
			<SectionHeader
				title="Default model"
				description="Selected automatically when starting a new conversation"
			/>
			<Card>
				<div className="divide-y divide-border">
					{CHAT_MODELS.map((group) => {
						const groupAvailable =
							!isLoaded || isProviderAvailable(group.provider);

						return (
							<div key={group.provider}>
								<div className="flex items-center justify-between px-5 pt-3.5 pb-1.5">
									<span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/70">
										{group.provider}
									</span>
									{isLoaded && !groupAvailable && (
										<Link
											href="/settings#ai-providers"
											className="inline-flex items-center gap-0.5 text-[11px] font-medium text-primary hover:underline underline-offset-2"
										>
											<span>Configure in Settings</span>
											<ArrowUpRight className="h-3 w-3" />
										</Link>
									)}
								</div>
								{group.options.map((option) => {
									const optionDisabled = isLoaded && !groupAvailable;
									const active =
										defaultModel === option.value && !optionDisabled;
									const label =
										group.provider === 'PRIVATE' &&
										groupAvailable &&
										config?.private_llm_model
											? config.private_llm_model
											: option.label;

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
													{label}
												</p>
												<p className="mt-0.5 text-[11.5px] text-muted-foreground">
													{optionDisabled
														? 'Not configured — verify credentials in AI Providers below'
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
