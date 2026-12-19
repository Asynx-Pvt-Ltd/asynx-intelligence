'use client';

import { Compass, HelpCircle, Keyboard } from 'lucide-react';
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from '@/src/components/ui/dropdown-menu';
import { cn } from '@/src/lib/utils';
import { useWorkspaceTutorialStore } from '@/src/stores/tutorial/workspaceTutorialStore';

interface HelpMenuButtonProps {
	side?: 'top' | 'bottom' | 'right' | 'left';
	align?: 'start' | 'center' | 'end';
	className?: string;
	showTourAnchor?: boolean;
	onAction?: () => void;
}

export function HelpMenuButton({
	side = 'bottom',
	align = 'end',
	className,
	showTourAnchor = false,
	onAction,
}: HelpMenuButtonProps) {
	const startTutorial = useWorkspaceTutorialStore((s) => s.startTutorial);
	const setShortcutsOpen = useWorkspaceTutorialStore((s) => s.setShortcutsOpen);

	const handleStartTutorial = () => {
		onAction?.();
		startTutorial();
	};

	const handleOpenShortcuts = () => {
		onAction?.();
		setShortcutsOpen(true);
	};

	return (
		<DropdownMenu>
			<DropdownMenuTrigger asChild>
				<button
					type="button"
					data-tour={showTourAnchor ? 'tour-help' : undefined}
					title="Help & tutorial"
					aria-label="Help and tutorial"
					className={cn(
						'flex h-8 w-8 items-center justify-center rounded-lg cursor-pointer',
						'text-muted-foreground hover:text-foreground hover:bg-muted/70',
						'active:scale-[0.95] transition-all duration-150',
						'outline-none focus-visible:ring-1 focus-visible:ring-ring',
						className,
					)}
				>
					<HelpCircle className="h-4 w-4" />
				</button>
			</DropdownMenuTrigger>

			<DropdownMenuContent
				side={side}
				align={align}
				sideOffset={8}
				className="w-56 rounded-xl border border-border bg-popover p-1.5 shadow-lg"
			>
				<DropdownMenuItem
					onClick={handleStartTutorial}
					className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px]"
				>
					<Compass className="h-4 w-4 text-primary shrink-0" />
					<div className="flex flex-col min-w-0">
						<span className="font-medium text-foreground">Start tutorial</span>
						<span className="text-[11px] text-muted-foreground">
							Guided workspace tour
						</span>
					</div>
				</DropdownMenuItem>

				<DropdownMenuSeparator className="my-1" />

				<DropdownMenuItem
					onClick={handleOpenShortcuts}
					className="flex cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-[13px]"
				>
					<span className="flex items-center gap-2.5">
						<Keyboard className="h-4 w-4 text-muted-foreground shrink-0" />
						<span>Keyboard shortcuts</span>
					</span>
					<kbd className="rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
						⌘/
					</kbd>
				</DropdownMenuItem>
			</DropdownMenuContent>
		</DropdownMenu>
	);
}
