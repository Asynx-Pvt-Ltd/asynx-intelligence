'use client';

import { useI18n } from '@/src/i18n/I18nProvider';

export default function HowItWorksSection() {
	const { t } = useI18n();

	return (
		<section
			id="how-it-works"
			className="scroll-mt-14 border-b border-[#141413]/12 dark:border-white/10"
		>
			<div className="mx-auto max-w-[1400px] px-5 py-20 sm:px-8 lg:px-12 lg:py-24">
				<div className="max-w-3xl mb-12">
					<p className="font-mono text-[11px] tracking-[0.2em] rtl:tracking-normal uppercase text-[#1D4ED8] dark:text-[#4F83FF]">
						02 / {t.masthead.nav.showcase}
					</p>
					<h2 className="mt-3 font-display text-3xl sm:text-4xl lg:text-[2.6rem] font-semibold leading-[1.12] tracking-[-0.02em] rtl:tracking-normal text-[#141413] dark:text-[#F2F4F7]">
						{t.howItWorks.title}
					</h2>
				</div>

				<div className="grid grid-cols-1 gap-10 md:grid-cols-3 md:gap-8 lg:gap-12 border-t border-[#141413]/12 pt-10 dark:border-white/10">
					{t.howItWorks.steps.map((item) => (
						<article key={item.step} className="space-y-3">
							<span className="font-mono text-[11px] tracking-[0.18em] text-[#1D4ED8] dark:text-[#6E9BFF]">
								{item.step}
							</span>
							<h3 className="font-display text-xl font-semibold leading-snug text-[#141413] dark:text-[#F2F4F7]">
								{item.title}
							</h3>
							<p className="text-[14.5px] leading-[1.7] text-[#141413]/75 dark:text-white/75">
								{item.detail}
							</p>
						</article>
					))}
				</div>
			</div>
		</section>
	);
}
