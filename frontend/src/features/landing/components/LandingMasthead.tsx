'use client';

import Link from 'next/link';
import Logo from '@/src/components/ui/logo';
import { ThemeToggle } from '@/src/components/ui/themeToggle';

interface LandingMastheadProps {
	onNavigateSection: (sectionId: string) => void;
}

const NAV_LINKS = [
	{ label: 'The Meaning', href: '#meaning' },
	{ label: 'Live Trace', href: '#live-trace' },
	{ label: 'Architecture', href: '#architecture' },
] as const;

export default function LandingMasthead({
	onNavigateSection,
}: LandingMastheadProps) {
	return (
		<header className="sticky top-0 z-50 border-b border-[#141413]/12 bg-[#F7F5F0]/88 backdrop-blur-md dark:border-white/10 dark:bg-[#0B0D12]/88">
			<div className="mx-auto flex h-14 max-w-[1400px] items-center justify-between px-5 sm:px-8 lg:px-12">
				{/* Left Brand Lockup */}
				<button
					type="button"
					onClick={() => onNavigateSection('#top')}
					className="group flex items-center gap-2.5 text-left cursor-pointer"
					aria-label="Scroll to top of Keystone"
				>
					<Logo className="h-5 w-5 text-[#1D4ED8] dark:text-[#4F83FF] transition-transform duration-300 group-hover:scale-105" />
					<div className="flex items-baseline gap-2">
						<span className="font-serif text-[16px] font-medium tracking-[0.14em] uppercase text-[#141413] dark:text-[#F2F4F7]">
							Keystone
						</span>
						<span className="hidden sm:inline font-mono text-[11px] tracking-widest uppercase text-[#141413]/50 dark:text-white/45">
							/ Asynx
						</span>
					</div>
				</button>

				{/* Center Editorial Anchors */}
				<nav
					aria-label="Primary landing sections"
					className="hidden md:flex items-center gap-8"
				>
					{NAV_LINKS.map((item) => (
						<button
							key={item.href}
							type="button"
							onClick={() => onNavigateSection(item.href)}
							className="text-[12.5px] font-medium tracking-wide text-[#141413]/70 hover:text-[#141413] dark:text-white/65 dark:hover:text-white underline-offset-4 hover:underline transition-colors cursor-pointer"
						>
							{item.label}
						</button>
					))}
				</nav>

				{/* Right Access Actions */}
				<div className="flex items-center gap-4 sm:gap-5">
					<ThemeToggle className="h-8 w-8 text-[#141413]/70 hover:text-[#141413] dark:text-white/70 dark:hover:text-white" />
					<Link
						href="/sign-in"
						className="text-[12.5px] font-medium text-[#141413]/80 hover:text-[#141413] dark:text-white/80 dark:hover:text-white underline-offset-4 hover:underline transition-colors"
					>
						Sign In
					</Link>
					<Link
						href="/sign-up"
						className="inline-flex h-8.5 items-center rounded-[2px] bg-[#141413] px-4 text-[12px] font-medium tracking-wide text-[#F7F5F0] hover:bg-[#1D4ED8] dark:bg-[#4F83FF] dark:text-white dark:hover:bg-[#3B6FE8] transition-colors duration-200"
					>
						Start Evaluating
					</Link>
				</div>
			</div>
		</header>
	);
}
