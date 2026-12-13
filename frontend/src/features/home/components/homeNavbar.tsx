'use client';

import { cn } from '@/src/lib/utils';
import { useChatSidebarStore } from '@/src/stores/chat/chatSidebarStore';
import { PanelLeft } from 'lucide-react';

interface HomeNavbarProps {
	className?: string;
}

const HomeNavbar = ({ className }: HomeNavbarProps) => {
	const openMobile = useChatSidebarStore((s) => s.openMobile);

	return (
		<header
			className={cn(
				'flex h-12 shrink-0 items-center justify-between px-4 md:px-5',
				'border-b border-border bg-background/85 backdrop-blur-md',
				className,
			)}
		>
			<div className="flex items-center gap-2.5">
				<button
					type="button"
					onClick={openMobile}
					aria-label="Open navigation"
					className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground transition-colors md:hidden"
				>
					<PanelLeft className="h-4 w-4" />
				</button>

				<div className="flex items-baseline gap-1.5">
					<span className="text-[13px] font-semibold tracking-tight text-foreground">
						Keystone
					</span>
					<span className="hidden sm:inline text-[11.5px] text-muted-foreground">
						by Asynx
					</span>
				</div>
			</div>

			<a
				href="https://asynx.in"
				target="_blank"
				rel="noopener noreferrer"
				className="text-[11.5px] text-muted-foreground hover:text-foreground transition-colors tracking-wide"
			>
				Asynx Engineering
			</a>
		</header>
	);
};

export default HomeNavbar;
