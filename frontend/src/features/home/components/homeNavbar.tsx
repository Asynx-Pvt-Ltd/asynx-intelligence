'use client';

import { cn } from '@/src/lib/utils';

interface HomeNavbarProps {
	className?: string;
}

const HomeNavbar = ({ className }: HomeNavbarProps) => {
	return (
		<header
			className={cn(
				'flex h-12 items-center justify-between px-5',
				'border-b border-border bg-background',
				className,
			)}
		>
			<span className="text-[13px] font-semibold tracking-tight text-foreground">
				Aria
			</span>

			<span className="text-[11px] text-muted-foreground/50 tracking-wide">
				Asynx Intelligence
			</span>
		</header>
	);
};

export default HomeNavbar;
