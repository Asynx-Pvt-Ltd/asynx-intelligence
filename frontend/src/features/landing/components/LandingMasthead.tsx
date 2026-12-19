'use client';

import Link from 'next/link';
import Logo from '@/src/components/ui/logo';
import { ThemeToggle } from '@/src/components/ui/themeToggle';
import { useI18n } from '@/src/i18n/I18nProvider';
import { LanguageSwitcher } from '@/src/i18n/LanguageSwitcher';

interface LandingMastheadProps {
	onNavigateSection: (sectionId: string) => void;
}

export default function LandingMasthead({
	onNavigateSection,
}: LandingMastheadProps) {
	const { t } = useI18n();

	const navLinks = [
		{ label: t.masthead.nav.meaning, href: '#why-keystone' },
		{ label: t.masthead.nav.showcase, href: '#how-it-works' },
		{ label: t.masthead.nav.liveTrace, href: '#use-cases' },
		{ label: t.masthead.nav.architecture, href: '#security' },
	] as const;

	return (
		<header className="sticky top-0 z-50 border-b border-[#141413]/12 bg-[#F7F5F0]/88 backdrop-blur-md dark:border-white/10 dark:bg-[#0B0D12]/88">
			<div className="mx-auto flex h-14 max-w-[1400px] items-center justify-between px-5 sm:px-8 lg:px-12">
				{/* Left / Start Brand Lockup */}
				<button
					type="button"
					onClick={() => onNavigateSection('#top')}
					className="group flex items-center gap-2.5 text-start cursor-pointer"
					aria-label={t.masthead.aria.scrollTop}
				>
					<Logo className="h-5 w-5 text-[#1D4ED8] dark:text-[#4F83FF] transition-transform duration-300 group-hover:scale-105" />
					<div className="flex items-baseline gap-2">
						<span className="font-display text-[16px] font-semibold tracking-[0.14em] rtl:tracking-normal uppercase text-[#141413] dark:text-[#F2F4F7]">
							{t.masthead.brand}
						</span>
						<span
							dir="ltr"
							className="hidden sm:inline font-mono text-[11px] tracking-widest uppercase text-[#141413]/50 dark:text-white/45"
						>
							{t.masthead.byAsynx}
						</span>
					</div>
				</button>

				{/* Center Editorial Anchors */}
				<nav
					aria-label={t.masthead.aria.primaryNav}
					className="hidden lg:flex items-center gap-7"
				>
					{navLinks.map((item) => (
						<button
							key={item.href}
							type="button"
							onClick={() => onNavigateSection(item.href)}
							className="text-[12.5px] font-medium tracking-wide rtl:tracking-normal text-[#141413]/70 hover:text-[#141413] dark:text-white/65 dark:hover:text-white underline-offset-4 hover:underline transition-colors cursor-pointer"
						>
							{item.label}
						</button>
					))}
					<Link
						href="/contact"
						className="text-[12.5px] font-medium tracking-wide rtl:tracking-normal text-[#141413]/70 hover:text-[#1D4ED8] dark:text-white/65 dark:hover:text-[#6E9BFF] underline-offset-4 hover:underline transition-colors"
					>
						{t.masthead.nav.contact}
					</Link>
				</nav>

				{/* Right / End Access Actions */}
				<div className="flex items-center gap-2.5 sm:gap-4">
					<LanguageSwitcher align="end" />
					<ThemeToggle
						side="bottom"
						className="h-8 w-8 text-[#141413]/70 hover:text-[#141413] dark:text-white/70 dark:hover:text-white"
					/>
					<Link
						href="/sign-in"
						className="hidden sm:inline-block text-[12.5px] font-medium text-[#141413]/80 hover:text-[#141413] dark:text-white/80 dark:hover:text-white underline-offset-4 hover:underline transition-colors"
					>
						{t.masthead.actions.signIn}
					</Link>
					<Link
						href="/sign-up"
						className="inline-flex h-8.5 items-center rounded-[2px] bg-[#141413] px-3.5 sm:px-4 text-[12px] font-medium tracking-wide rtl:tracking-normal text-[#F7F5F0] hover:bg-[#1D4ED8] dark:bg-[#4F83FF] dark:text-white dark:hover:bg-[#3B6FE8] transition-colors duration-200 whitespace-nowrap"
					>
						{t.masthead.actions.startEvaluating}
					</Link>
				</div>
			</div>
		</header>
	);
}
