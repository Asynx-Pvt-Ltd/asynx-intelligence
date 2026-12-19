'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import type { FormEvent } from 'react';
import { cn } from '@/src/lib/utils';

interface SettingsSaveBarProps {
	show: boolean;
	isDirty: boolean;
	saving: boolean;
	actionsDisabled: boolean;
	validationBlocker: string | null;
	saveFeedback: { type: 'success' | 'error'; message: string } | null;
	onSave: (event: FormEvent) => void;
}

export function SettingsSaveBar({
	show,
	isDirty,
	saving,
	actionsDisabled,
	validationBlocker,
	saveFeedback,
	onSave,
}: SettingsSaveBarProps) {
	return (
		<AnimatePresence initial={false}>
			{show && (
				<motion.form
					key="settings-save-bar"
					initial={{ opacity: 0, y: 12 }}
					animate={{ opacity: 1, y: 0 }}
					exit={{ opacity: 0, y: 12 }}
					transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
					onSubmit={onSave}
					className="shrink-0 border-t border-border/60 bg-background/90 backdrop-blur-md px-6 sm:px-10 py-3"
				>
					<div className="mx-auto flex w-full max-w-[620px] flex-wrap items-center justify-between gap-3">
						<div className="min-w-0 flex-1">
							{validationBlocker ? (
								<div
									role="status"
									className="flex items-center gap-2 text-[12px] text-amber-700 dark:text-amber-300"
								>
									<AlertCircle className="h-3.5 w-3.5 shrink-0" />
									<span className="truncate sm:whitespace-normal">
										{validationBlocker}
									</span>
								</div>
							) : saveFeedback ? (
								<div
									role="status"
									className={cn(
										'flex items-center gap-2 text-[12px]',
										saveFeedback.type === 'success'
											? 'text-emerald-700 dark:text-emerald-400'
											: 'text-destructive',
									)}
								>
									{saveFeedback.type === 'success' ? (
										<CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
									) : (
										<AlertCircle className="h-3.5 w-3.5 shrink-0" />
									)}
									<span>{saveFeedback.message}</span>
								</div>
							) : isDirty ? (
								<div className="flex items-center gap-2 text-[12px] font-medium text-foreground">
									<span
										aria-hidden
										className="h-2 w-2 shrink-0 rounded-full bg-primary"
									/>
									<span>Unsaved changes</span>
								</div>
							) : (
								<span className="text-[12px] text-muted-foreground">
									All changes saved
								</span>
							)}
						</div>

						<button
							type="submit"
							disabled={
								!isDirty || actionsDisabled || Boolean(validationBlocker)
							}
							className={cn(
								'inline-flex h-9 shrink-0 items-center gap-2 rounded-lg px-4 cursor-pointer',
								'bg-primary text-primary-foreground text-[13px] font-medium shadow-xs',
								'hover:bg-primary/90 transition-colors duration-150',
								'disabled:cursor-not-allowed disabled:opacity-50',
							)}
						>
							{saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
							<span>{saving ? 'Saving…' : 'Save settings'}</span>
						</button>
					</div>
				</motion.form>
			)}
		</AnimatePresence>
	);
}
