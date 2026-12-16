'use client';

import { motion } from 'framer-motion';
import { Keyboard } from 'lucide-react';
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from '@/src/components/ui/dialog';
import {
	KEYBOARD_SHORTCUTS,
	SHORTCUT_GROUPS,
} from '@/src/constants/shortcuts.constants';
import { cn } from '@/src/lib/utils';

interface KeyboardShortcutsDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
}

export default function KeyboardShortcutsDialog({
	open,
	onOpenChange,
}: KeyboardShortcutsDialogProps) {
	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="p-0 overflow-hidden gap-0 border-border/60">
				<DialogHeader className="px-6 py-4 border-b border-border/60 pr-12">
					<div className="flex items-center gap-2.5">
						<span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary-subtle text-primary">
							<Keyboard className="h-3.5 w-3.5" />
						</span>
						<DialogTitle>Keyboard shortcuts</DialogTitle>
						<DialogDescription className="sr-only">
							Workspace keyboard shortcuts
						</DialogDescription>
					</div>
				</DialogHeader>

				<motion.div
					initial={{ opacity: 0, y: 4 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
					className="max-h-[65vh] overflow-y-auto px-6 py-5 space-y-6 scrollbar-thin"
				>
					{SHORTCUT_GROUPS.map((group) => {
						const items = KEYBOARD_SHORTCUTS.filter(
							(item) => item.group === group,
						);
						return (
							<div key={group}>
								<p className="mb-2.5 text-[10.5px] font-semibold uppercase tracking-widest text-muted-foreground/65">
									{group}
								</p>
								<div className="space-y-1">
									{items.map(({ keys, description }) => (
										<div
											key={description}
											className="flex items-center justify-between gap-4 rounded-lg px-2 py-2 hover:bg-muted/40 transition-colors duration-150"
										>
											<span className="text-[13px] text-foreground/85">
												{description}
											</span>
											<div className="flex items-center gap-1 shrink-0">
												{keys.map((key) => (
													<kbd
														key={key}
														className={cn(
															'inline-flex items-center justify-center min-w-[1.5rem] h-6 px-1.5 rounded-md',
															'border border-border/70 bg-muted/70',
															'text-[11px] font-mono font-medium text-foreground/90',
														)}
													>
														{key}
													</kbd>
												))}
											</div>
										</div>
									))}
								</div>
							</div>
						);
					})}
				</motion.div>
			</DialogContent>
		</Dialog>
	);
}
