'use client';

import { cn } from '@/src/lib/utils';
import { CustodyPill } from '@/src/components/chat/CustodyNotice';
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
				'flex h-12 shrink-0 items-center justify-between px-4 md:px-6',
				'border-b border-border/60 bg-background/80 backdrop-blur-md',
				className,
			)}
		>
			<div className="flex items-center gap-2.5">
				<button
					type="button"
					onClick={openMobile}
					aria-label="Open navigation"
					className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted/80 hover:text-foreground transition-colors md:hidden"
				>
					<PanelLeft className="h-4 w-4" />
				</button>

				<span className="text-[13.5px] font-semibold tracking-tight text-foreground">
					Keystone
				</span>
			</div>

			<div className="flex items-center gap-2">
				<CustodyPill className="hidden sm:inline-flex" />
			</div>
		</header>
	);
};

export default HomeNavbar;
