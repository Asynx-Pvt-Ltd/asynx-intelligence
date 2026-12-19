'use client';

import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { useI18n } from '@/src/i18n/I18nProvider';

interface LandingFooterProps {
	onNavigateSection: (sectionId: string) => void;
}

export default function LandingFooter({
	onNavigateSection,
}: LandingFooterProps) {
	const year = new Date().getFullYear();
	const { t } = useI18n();

	return (
		<footer>
			{/* Chapter 06 — Closing Monograph & Evaluation Invitation */}
			<section className="mx-auto max-w-[1400px] px-5 py-24 sm:px-8 lg:px-12 lg:py-32">
				<div className="max-w-3xl">
					<p className="font-mono text-[11px] tracking-[0.2em] rtl:tracking-normal uppercase text-[#1D4ED8] dark:text-[#4F83FF]">
						{t.footer.eyebrow}
					</p>
					<h2 className="mt-4 font-display text-4xl sm:text-5xl lg:text-[3.5rem] font-semibold leading-[1.08] tracking-[-0.025em] rtl:tracking-normal text-[#141413] dark:text-[#F2F4F7]">
						{t.footer.headline}
					</h2>
					<p className="mt-5 max-w-2xl text-[16px] leading-[1.7] text-[#141413]/75 dark:text-white/75">
						{t.footer.subheadline}
					</p>

					<div className="mt-9 flex flex-wrap items-center gap-4">
						<Link
							href="/sign-up"
							className="inline-flex h-11 items-center gap-2 rounded-[2px] bg-[#141413] px-6 text-[13px] font-medium tracking-wide rtl:tracking-normal text-[#F7F5F0] hover:bg-[#1D4ED8] dark:bg-[#4F83FF] dark:text-white dark:hover:bg-[#3B6FE8] transition-colors"
						>
							<span>{t.footer.primaryCta}</span>
							<ArrowRight className="h-4 w-4 rtl:scale-x-[-1]" />
						</Link>
						<Link
							href="/contact"
							className="inline-flex h-11 items-center border border-[#141413]/25 px-6 text-[13px] font-medium tracking-wide rtl:tracking-normal text-[#141413] hover:border-[#1D4ED8] hover:text-[#1D4ED8] dark:border-white/25 dark:text-white dark:hover:border-[#4F83FF] dark:hover:text-[#6E9BFF] transition-colors rounded-[2px]"
						>
							{t.footer.contactCta}
						</Link>
						<Link
							href="/sign-in"
							className="inline-flex h-11 items-center px-2 text-[13px] font-medium text-[#141413]/75 hover:text-[#141413] dark:text-white/75 dark:hover:text-white underline-offset-4 hover:underline transition-colors"
						>
							{t.footer.secondaryCta}
						</Link>
					</div>
				</div>
			</section>

			{/* Hairline 4-Column Colophon */}
			<div className="border-t border-[#141413]/12 dark:border-white/10">
				<div className="mx-auto grid max-w-[1400px] grid-cols-1 gap-8 px-5 py-10 sm:grid-cols-2 lg:grid-cols-4 sm:px-8 lg:px-12">
					<div className="space-y-1.5">
						<p className="font-display text-[15px] font-semibold tracking-[0.14em] rtl:tracking-normal uppercase text-[#141413] dark:text-white">
							{t.masthead.brand}
						</p>
						<p className="text-[12.5px] text-[#141413]/65 dark:text-white/60">
							{t.footer.tagline}
						</p>
						<p className="font-mono text-[11px] text-[#141413]/45 dark:text-white/40">
							© {year} {t.footer.copyrightSuffix} ·{' '}
							<a
								href="https://asynx.in"
								target="_blank"
								rel="noopener noreferrer"
								className="hover:underline underline-offset-4"
							>
								asynx.in
							</a>
						</p>
					</div>

					<div className="space-y-2 text-[12.5px]">
						<p className="font-mono text-[10.5px] uppercase tracking-[0.16em] rtl:tracking-normal text-[#141413]/45 dark:text-white/45">
							{t.footer.colArchitecture}
						</p>
						<div className="flex flex-col items-start gap-1.5 text-[#141413]/75 dark:text-white/75">
							<button
								type="button"
								onClick={() => onNavigateSection('#why-keystone')}
								className="hover:text-[#1D4ED8] dark:hover:text-[#6E9BFF] cursor-pointer text-start"
							>
								{t.masthead.nav.meaning}
							</button>
							<button
								type="button"
								onClick={() => onNavigateSection('#how-it-works')}
								className="hover:text-[#1D4ED8] dark:hover:text-[#6E9BFF] cursor-pointer text-start"
							>
								{t.masthead.nav.showcase}
							</button>
							<button
								type="button"
								onClick={() => onNavigateSection('#use-cases')}
								className="hover:text-[#1D4ED8] dark:hover:text-[#6E9BFF] cursor-pointer text-start"
							>
								{t.masthead.nav.liveTrace}
							</button>
							<button
								type="button"
								onClick={() => onNavigateSection('#security')}
								className="hover:text-[#1D4ED8] dark:hover:text-[#6E9BFF] cursor-pointer text-start"
							>
								{t.masthead.nav.architecture}
							</button>
							<button
								type="button"
								onClick={() => onNavigateSection('#faq')}
								className="hover:text-[#1D4ED8] dark:hover:text-[#6E9BFF] cursor-pointer text-start"
							>
								FAQ
							</button>
						</div>
					</div>

					<div className="space-y-2 text-[12.5px]">
						<p className="font-mono text-[10.5px] uppercase tracking-[0.16em] rtl:tracking-normal text-[#141413]/45 dark:text-white/45">
							{t.footer.colAccess}
						</p>
						<div className="flex flex-col items-start gap-1.5 text-[#141413]/75 dark:text-white/75">
							<Link
								href="/sign-in"
								className="hover:text-[#1D4ED8] dark:hover:text-[#6E9BFF]"
							>
								{t.masthead.actions.signIn}
							</Link>
							<Link
								href="/sign-up"
								className="hover:text-[#1D4ED8] dark:hover:text-[#6E9BFF]"
							>
								{t.footer.createWorkspace}
							</Link>
							<Link
								href="/contact"
								className="hover:text-[#1D4ED8] dark:hover:text-[#6E9BFF]"
							>
								{t.footer.contactSales}
							</Link>
						</div>
					</div>

					<div className="space-y-2 text-[12.5px]">
						<p className="font-mono text-[10.5px] uppercase tracking-[0.16em] rtl:tracking-normal text-[#141413]/45 dark:text-white/45">
							{t.footer.colInvariants}
						</p>
						<p
							dir="auto"
							className="font-mono text-[11.5px] leading-relaxed text-[#141413]/65 dark:text-white/60 text-start"
						>
							{t.footer.systemInvariants}
						</p>
					</div>
				</div>
			</div>
		</footer>
	);
}
