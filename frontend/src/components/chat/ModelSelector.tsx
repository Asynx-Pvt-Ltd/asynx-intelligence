'use client';

import { Check, ChevronDown } from 'lucide-react';
import {
	DropdownMenu,
	DropdownMenuTrigger,
	DropdownMenuContent,
	DropdownMenuItem,
} from '@/src/components/ui/dropdown-menu';
import { cn } from '@/src/lib/utils';
import {
	CHAT_MODELS,
	getChatModelMeta,
	type ChatModelId,
} from '@/src/constants/chat/chatModels.constants';
import { type Dispatch, type SetStateAction } from 'react';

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
					<span className="max-w-[130px] truncate">{selected.label}</span>
					<ChevronDown className="h-3 w-3 opacity-60 shrink-0" />
				</button>
			</DropdownMenuTrigger>

			<DropdownMenuContent
				align="end"
				sideOffset={8}
				className="w-72 rounded-xl border border-border bg-popover p-1.5 shadow-lg"
			>
				{CHAT_MODELS.map((group) => (
					<div key={group.provider} className="py-0.5">
						{group.options.length > 0 && (
							<p className="px-2.5 pt-1.5 pb-1 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/70">
								{group.provider}
							</p>
						)}
						{group.options.map((model) => {
							const isSelected = model.value === selected.value;
							return (
								<DropdownMenuItem
									key={model.value}
									onClick={() => onChange(model.value)}
									className={cn(
										'flex items-start justify-between gap-2 rounded-lg px-2.5 py-2 cursor-pointer',
										'transition-colors',
										isSelected
											? 'bg-primary-subtle text-foreground'
											: 'text-foreground hover:bg-accent',
									)}
								>
									<div className="min-w-0 flex-1">
										<p
											className={cn(
												'text-[13px] leading-tight',
												isSelected ? 'font-semibold text-primary' : 'font-medium',
											)}
										>
											{model.label}
										</p>
										<p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">
											{model.description}
										</p>
									</div>
									{isSelected && (
										<Check className="mt-0.5 h-3.5 w-3.5 text-primary shrink-0" />
									)}
								</DropdownMenuItem>
							);
						})}
					</div>
				))}
			</DropdownMenuContent>
		</DropdownMenu>
	);
}
