'use client';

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
			<DialogContent className="p-0 overflow-hidden gap-0">
				<DialogHeader className="px-5 py-4 border-b border-border pr-12">
					<div className="flex items-center gap-2.5">
						<span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary-subtle text-primary">
							<Keyboard className="h-3.5 w-3.5" />
						</span>
						<div>
							<DialogTitle>Keyboard Shortcuts</DialogTitle>
							<DialogDescription>
								Navigate threads and compose without leaving the keyboard.
							</DialogDescription>
						</div>
					</div>
				</DialogHeader>

				<div className="max-h-[65vh] overflow-y-auto px-5 py-4 space-y-5 scrollbar-thin">
					{SHORTCUT_GROUPS.map((group) => {
						const items = KEYBOARD_SHORTCUTS.filter(
							(item) => item.group === group,
						);
						return (
							<div key={group}>
								<p className="mb-2 px-1 text-[10.5px] font-semibold uppercase tracking-widest text-muted-foreground/75">
									{group}
								</p>
								<div className="space-y-1">
									{items.map(({ keys, description }) => (
										<div
											key={description}
											className="flex items-center justify-between gap-3 rounded-lg px-2 py-2 hover:bg-muted/45 transition-colors duration-150"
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
															'border border-border bg-muted',
															'text-[11px] font-mono font-medium text-foreground shadow-xs',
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
				</div>

				<div className="px-5 py-3 border-t border-border bg-muted/25">
					<p className="text-[11px] text-muted-foreground text-center">
						Asynx Intelligence ·{' '}
						<a
							href="https://asynx.in"
							target="_blank"
							rel="noopener noreferrer"
							className="hover:text-foreground transition-colors"
						>
							asynx.in
						</a>
					</p>
				</div>
			</DialogContent>
		</Dialog>
	);
}
