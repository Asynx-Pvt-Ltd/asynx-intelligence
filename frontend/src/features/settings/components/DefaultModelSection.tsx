'use client';

import { Check } from 'lucide-react';
import { CHAT_MODELS } from '@/src/constants/chat/chatModels.constants';
import { useDefaultModelPreference } from '@/src/hooks/useDefaultModelPreference';
import { cn } from '@/src/lib/utils';
import { Card, SectionHeader } from './SettingsPrimitives';

export default function DefaultModelSection() {
	const { defaultModel, saveDefaultModel: handleModelChange } =
		useDefaultModelPreference();

	return (
		<section>
			<SectionHeader
				title="Default model"
				description="Selected automatically when starting a new conversation"
			/>
			<Card>
				<div className="divide-y divide-border">
					{CHAT_MODELS.map((group) => (
						<div key={group.provider}>
							<div className="px-5 pt-3.5 pb-1.5">
								<span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/70">
									{group.provider}
								</span>
							</div>
							{group.options.map((option) => {
								const active = defaultModel === option.value;
								return (
									<button
										key={option.value}
										type="button"
										onClick={() => handleModelChange(option.value)}
										className={cn(
											'flex w-full items-center justify-between gap-4 px-5 py-3 cursor-pointer',
											'text-left transition-colors duration-100',
											active ? 'bg-primary-subtle' : 'hover:bg-muted/40',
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
												{option.description}
											</p>
										</div>
										{active && (
											<Check className="h-4 w-4 text-primary shrink-0" />
										)}
									</button>
								);
							})}
						</div>
					))}
				</div>
			</Card>
		</section>
	);
}
