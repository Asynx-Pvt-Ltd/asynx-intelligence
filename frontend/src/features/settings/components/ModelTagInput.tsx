'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { Plus, X } from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/src/lib/utils';
import { settingsInputClass } from './OrgAiProviderFields';

interface ModelTagInputProps {
	id?: string;
	value: string[];
	onChange: (next: string[]) => void;
	placeholder?: string;
	disabled?: boolean;
	className?: string;
}

function splitModelTokens(raw: string): string[] {
	return raw
		.replace(/\n/g, ',')
		.split(',')
		.map((part) => part.trim())
		.filter(Boolean);
}

/**
 * Reusable multi-model tag/chip input supporting Enter, comma, paste splitting,
 * duplicate prevention, and animated pill add/remove transitions.
 */
export function ModelTagInput({
	id,
	value,
	onChange,
	placeholder = 'Add model ID',
	disabled = false,
	className,
}: ModelTagInputProps) {
	const [draft, setDraft] = useState('');
	const [duplicateError, setDuplicateError] = useState<string | null>(null);

	const commitTokens = (raw: string) => {
		const tokens = splitModelTokens(raw);
		if (tokens.length === 0) {
			setDraft('');
			return;
		}

		const next = [...value];
		const existing = new Set(value);
		const duplicates: string[] = [];

		for (const token of tokens) {
			if (existing.has(token)) {
				if (!duplicates.includes(token)) {
					duplicates.push(token);
				}
				continue;
			}
			existing.add(token);
			next.push(token);
		}

		if (next.length !== value.length) {
			onChange(next);
		}

		if (duplicates.length > 0) {
			setDuplicateError(`Already added: ${duplicates.join(', ')}`);
		} else {
			setDuplicateError(null);
		}
		setDraft('');
	};

	const handleInputChange = (nextRaw: string) => {
		if (duplicateError) setDuplicateError(null);
		if (nextRaw.includes(',') || nextRaw.includes('\n')) {
			const parts = nextRaw.replace(/\n/g, ',').split(',');
			const remainder = parts.pop() ?? '';
			const committed = parts.join(',');
			if (committed.trim()) {
				commitTokens(committed);
			}
			setDraft(remainder);
			return;
		}
		setDraft(nextRaw);
	};

	const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
		if (e.key === 'Enter') {
			e.preventDefault();
			if (!disabled && draft.trim()) {
				commitTokens(draft);
			}
		} else if (e.key === 'Backspace' && !draft && value.length > 0 && !disabled) {
			onChange(value.slice(0, -1));
			if (duplicateError) setDuplicateError(null);
		}
	};

	const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
		const pasted = e.clipboardData.getData('text');
		if (!pasted.includes(',') && !pasted.includes('\n')) return;
		e.preventDefault();
		if (!disabled) {
			commitTokens(`${draft}${pasted}`);
		}
	};

	const handleRemove = (target: string) => {
		if (disabled) return;
		if (duplicateError) setDuplicateError(null);
		onChange(value.filter((item) => item !== target));
	};

	return (
		<div className={cn('space-y-2', className)}>
			<div className="flex items-center gap-2">
				<input
					id={id}
					type="text"
					value={draft}
					onChange={(e) => handleInputChange(e.target.value)}
					onKeyDown={handleKeyDown}
					onPaste={handlePaste}
					onBlur={() => {
						if (!disabled && draft.trim()) {
							commitTokens(draft);
						}
					}}
					placeholder={placeholder}
					disabled={disabled}
					spellCheck={false}
					autoComplete="off"
					className={cn(settingsInputClass, 'font-mono text-[12.5px] flex-1')}
				/>
				<button
					type="button"
					onClick={() => commitTokens(draft)}
					disabled={disabled || !draft.trim()}
					className={cn(
						'inline-flex h-9 shrink-0 items-center gap-1 rounded-lg px-3 cursor-pointer',
						'border border-border bg-background text-[12px] font-medium text-foreground',
						'hover:border-primary-border hover:text-primary transition-colors duration-150',
						'disabled:cursor-not-allowed disabled:opacity-45',
					)}
				>
					<Plus className="h-3.5 w-3.5" />
					<span>Add</span>
				</button>
			</div>

			<AnimatePresence initial={false}>
				{duplicateError && (
					<motion.p
						initial={{ opacity: 0, y: -2 }}
						animate={{ opacity: 1, y: 0 }}
						exit={{ opacity: 0, y: -2 }}
						transition={{ duration: 0.15 }}
						role="alert"
						className="text-[11.5px] text-destructive"
					>
						{duplicateError}
					</motion.p>
				)}
			</AnimatePresence>

			{value.length > 0 && (
				<div className="flex flex-wrap items-center gap-1.5">
					<AnimatePresence initial={false}>
						{value.map((modelId) => (
							<motion.span
								key={modelId}
								layout
								initial={{ opacity: 0, scale: 0.9 }}
								animate={{ opacity: 1, scale: 1 }}
								exit={{ opacity: 0, scale: 0.85 }}
								transition={{ duration: 0.15, ease: [0.22, 1, 0.36, 1] }}
								className="inline-flex items-center gap-1 rounded-md border border-border bg-muted/45 pl-2 pr-1 py-0.5 font-mono text-[11.5px] text-foreground"
							>
								<span className="max-w-[240px] truncate">{modelId}</span>
								<button
									type="button"
									onClick={() => handleRemove(modelId)}
									disabled={disabled}
									aria-label={`Remove ${modelId}`}
									className="flex h-4 w-4 items-center justify-center rounded text-muted-foreground hover:bg-background hover:text-destructive cursor-pointer transition-colors disabled:cursor-not-allowed disabled:opacity-50"
								>
									<X className="h-3 w-3" />
								</button>
							</motion.span>
						))}
					</AnimatePresence>
				</div>
			)}
		</div>
	);
}
