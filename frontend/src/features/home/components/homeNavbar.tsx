'use client';

import ModelSelector from '@/src/components/chat/ModelSelector';
import { HelpMenuButton } from '@/src/components/tutorial/HelpMenuButton';
import { useDefaultModelPreference } from '@/src/hooks/useDefaultModelPreference';
import { cn } from '@/src/lib/utils';
import { useChatSidebarStore } from '@/src/stores/chat/chatSidebarStore';
import { PanelLeft, Settings } from 'lucide-react';
import Link from 'next/link';

interface HomeNavbarProps {
	className?: string;
}

const HomeNavbar = ({ className }: HomeNavbarProps) => {
	const openMobile = useChatSidebarStore((s) => s.openMobile);
	const { defaultModel, saveDefaultModel } = useDefaultModelPreference();

	return (
		<header
			className={cn(
				'flex h-12 shrink-0 items-center justify-between px-4 md:px-6',
				'border-b border-border/50 bg-background/80 backdrop-blur-md',
				className,
			)}
		>
			<div className="flex items-center gap-2">
				<button
					type="button"
					onClick={openMobile}
					aria-label="Open navigation"
					className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted/80 hover:text-foreground transition-colors md:hidden"
				>
					<PanelLeft className="h-4 w-4" />
				</button>

				<div data-tour="tour-model-selector">
					<ModelSelector
						value={defaultModel}
						onChange={saveDefaultModel}
						align="start"
					/>
				</div>
			</div>

			<div className="flex items-center gap-1.5">
				<HelpMenuButton showTourAnchor align="end" />

				<Link
					href="/settings"
					data-tour="tour-settings"
					aria-label="Settings"
					title="Settings"
					className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted/70 hover:text-foreground transition-colors"
				>
					<Settings className="h-4 w-4" />
				</Link>
			</div>
		</header>
	);
};

export default HomeNavbar;
