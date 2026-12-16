'use client';

import { ArrowUpRight, Check, ChevronDown, Lock } from 'lucide-react';
import Link from 'next/link';
import { type Dispatch, type SetStateAction } from 'react';
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from '@/src/components/ui/dropdown-menu';
import {
	CHAT_MODELS,
	getChatModelMeta,
	type ChatModelId,
} from '@/src/constants/chat/chatModels.constants';
import { useOrgAiAvailability } from '@/src/hooks/useOrgAiAvailability';
import { cn } from '@/src/lib/utils';

interface ModelSelectorProps {
	value: ChatModelId;
	onChange:
		| Dispatch<SetStateAction<ChatModelId>>
		| ((nextModel: ChatModelId) => void);
	className?: string;
	disabled?: boolean;
}

export default function ModelSelector({
	value,
	onChange,
	className,
	disabled = false,
}: ModelSelectorProps) {
	const selected = getChatModelMeta(value);
	const {
		isLoaded,
		isProviderAvailable,
		config: orgConfig,
	} = useOrgAiAvailability();

	const privateModelLabel = orgConfig?.private_llm_model;

	return (
		<DropdownMenu>
			<DropdownMenuTrigger asChild disabled={disabled}>
				<button
					type="button"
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
				>
					<span className="max-w-[145px] truncate">
						{selected.provider === 'PRIVATE' && privateModelLabel
							? privateModelLabel
							: selected.label}
					</span>
					<ChevronDown className="h-3 w-3 opacity-60 shrink-0" />
				</button>
			</DropdownMenuTrigger>

			<DropdownMenuContent
				align="end"
				sideOffset={8}
				className="w-80 rounded-xl border border-border bg-popover p-1.5 shadow-lg"
			>
				{CHAT_MODELS.map((group) => {
					const groupAvailable =
						!isLoaded || isProviderAvailable(group.provider);

					return (
						<div key={group.provider} className="py-0.5">
							{group.options.length > 0 && (
								<div className="flex items-center justify-between px-2.5 pt-1.5 pb-1">
									<span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/70">
										{group.provider}
									</span>
									{isLoaded && !groupAvailable && (
										<Link
											href="/settings#ai-providers"
											className="inline-flex items-center gap-0.5 text-[10px] font-medium text-primary hover:underline underline-offset-2"
										>
											<span>Configure in Settings</span>
											<ArrowUpRight className="h-2.5 w-2.5" />
										</Link>
									)}
								</div>
							)}

							{group.options.map((model) => {
								const isSelected = model.value === selected.value;
								const optionDisabled = isLoaded && !groupAvailable;
								const displayLabel =
									group.provider === 'PRIVATE' &&
									groupAvailable &&
									privateModelLabel
										? privateModelLabel
										: model.label;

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
											'flex items-start justify-between gap-2 rounded-lg px-2.5 py-2 transition-colors',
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
												{displayLabel}
											</p>
											<p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">
												{optionDisabled
													? 'Not configured — configure & verify in Settings'
													: model.description}
											</p>
										</div>

										{optionDisabled ? (
											<Lock className="mt-0.5 h-3.5 w-3.5 text-muted-foreground/70 shrink-0" />
										) : (
											isSelected && (
												<Check className="mt-0.5 h-3.5 w-3.5 text-primary shrink-0" />
											)
										)}
									</DropdownMenuItem>
								);
							})}
						</div>
					);
				})}
			</DropdownMenuContent>
		</DropdownMenu>
	);
}
