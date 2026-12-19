'use client';

import { MotionConfig } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import ArchitectureScrollytelling from '@/src/features/landing/components/ArchitectureScrollytelling';
import FaqSection from '@/src/features/landing/components/FaqSection';
import HowItWorksSection from '@/src/features/landing/components/HowItWorksSection';
import KeystoneArchInstrument from '@/src/features/landing/components/KeystoneArchInstrument';
import LandingFooter from '@/src/features/landing/components/LandingFooter';
import LandingMasthead from '@/src/features/landing/components/LandingMasthead';
import LiveExecutionStrip from '@/src/features/landing/components/LiveExecutionStrip';
import MeaningBroadsheet from '@/src/features/landing/components/MeaningBroadsheet';
import StructuralTicker from '@/src/features/landing/components/StructuralTicker';
import UseCasesSection from '@/src/features/landing/components/UseCasesSection';
import { useLenisScroll } from '@/src/features/landing/hooks/useLenisScroll';
import KeystoneUiShowcase from '@/src/features/showcase/components/KeystoneUiShowcase';
import { enConversion } from '@/src/i18n/dictionaries/en.conversion';
import { useI18n } from '@/src/i18n/I18nProvider';

const JSON_LD = {
	'@context': 'https://schema.org',
	'@graph': [
		{
			'@type': 'Organization',
			'@id': 'https://asynx.in/#organization',
			name: 'Asynx',
			legalName: 'Asynx Devs Private Limited',
			url: 'https://asynx.in',
			email: 'info@asynx.in',
			description:
				'Founder-led technical team planning, building, and operating custom software and private company AI systems with a 4-business-hour response SLA.',
		},
		{
			'@type': 'SoftwareApplication',
			'@id': 'https://keystone.asynx.in/#software',
			name: 'Keystone by Asynx',
			applicationCategory: 'BusinessApplication',
			operatingSystem: 'Web, Cloud, Self-Hosted Linux, Apple Silicon Server',
			url: 'https://keystone.asynx.in',
			publisher: {
				'@id': 'https://asynx.in/#organization',
			},
			description:
				'Private company AI workspace for 11-250 person teams featuring department access isolation, page citations across 12 formats, bring-your-own OpenAI/Claude/Grok keys, and self-hosted server auto-discovery.',
			featureList: [
				'Organization and admin-only department document isolation',
				'Exact page citations and inspectable step-by-step reasoning',
				'Support for 12 business formats (PDF, DOCX, XLSX, PPTX, CSV, MD, MARKDOWN, TXT, JSON, YML, YAML, LOG) up to 25 MB with duplicate skipping',
				'Bring your own OpenAI, Claude (Anthropic), or Grok (xAI) API keys',
				'Automatic model discovery for multiple self-hosted chat and document-indexing servers',
				'Strict Grounding mode and English, German, Arabic RTL, French, and Spanish workspaces',
			],
			offers: {
				'@type': 'Offer',
				price: '0',
				priceCurrency: 'USD',
				description:
					'Free Guided Sandbox with 25 daily chat requests and 3 daily document uploads up to 40 pages per PDF.',
			},
		},
		{
			'@type': 'FAQPage',
			'@id': 'https://keystone.asynx.in/#faq',
			mainEntity: enConversion.faq.items.map((item) => ({
				'@type': 'Question',
				name: item.q,
				acceptedAnswer: {
					'@type': 'Answer',
					text: item.a,
				},
			})),
		},
	],
};

const SERIALIZED_JSON_LD = JSON.stringify(JSON_LD).replace(/</g, '\\u003c');

export default function LandingPage() {
	const { scrollToSection } = useLenisScroll();
	const { t } = useI18n();

	return (
		<MotionConfig reducedMotion="user">
			<div
				id="top"
				className="min-h-screen bg-[#F7F5F0] text-[#141413] dark:bg-[#0B0D12] dark:text-[#F2F4F7] selection:bg-[#1D4ED8]/15"
			>
				<script
					type="application/ld+json"
					dangerouslySetInnerHTML={{ __html: SERIALIZED_JSON_LD }}
				/>

				<LandingMasthead onNavigateSection={scrollToSection} />

				<main>
					{/* Hero: Promise, First-Screen Proof, Primary CTA & Arch Instrument */}
					<section className="mx-auto max-w-[1400px] px-5 pt-12 pb-16 sm:px-8 lg:px-12 lg:pt-20 lg:pb-24">
						<div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-0 items-center">
							<div className="lg:col-span-5 lg:border-e lg:border-[#141413]/12 lg:pe-10 dark:lg:border-white/10">
								<p className="font-mono text-[11px] tracking-[0.2em] rtl:tracking-normal uppercase text-[#1D4ED8] dark:text-[#4F83FF]">
									{t.hero.eyebrow}
								</p>
								<h1 className="mt-4 font-display text-[2.2rem] sm:text-5xl lg:text-[2.95rem] font-semibold leading-[1.08] tracking-[-0.025em] rtl:tracking-normal text-[#141413] dark:text-[#F2F4F7]">
									{t.hero.headline}
								</h1>

								<p className="mt-5 text-[15.5px] leading-[1.7] text-[#141413]/75 dark:text-white/75">
									{t.hero.subheadline}
								</p>

								<div className="mt-8 flex flex-wrap items-center gap-5">
									<Link
										href="/sign-up"
										className="inline-flex h-11 items-center rounded-[2px] bg-[#141413] px-5 text-[13px] font-medium tracking-wide rtl:tracking-normal text-[#F7F5F0] hover:bg-[#1D4ED8] dark:bg-[#4F83FF] dark:text-white dark:hover:bg-[#3B6FE8] transition-colors"
									>
										{t.hero.primaryCta}
									</Link>
									<Link
										href="/contact"
										className="inline-flex h-11 items-center gap-1.5 text-[13px] font-medium text-[#141413]/85 hover:text-[#1D4ED8] dark:text-white/85 dark:hover:text-[#6E9BFF] underline underline-offset-4 transition-colors"
									>
										<span>{t.hero.contactCta}</span>
										<ArrowRight className="h-3.5 w-3.5 rtl:scale-x-[-1]" />
									</Link>
								</div>

								<p className="mt-3 text-[12.5px] text-[#141413]/65 dark:text-white/60">
									{t.hero.ctaMicrocopy}
								</p>

								<p className="mt-6 border-t border-[#141413]/12 pt-4 font-mono text-[11px] leading-relaxed text-[#141413]/60 dark:border-white/10 dark:text-white/55">
									{t.hero.invariantsLine}
								</p>
							</div>

							<div className="lg:col-span-7 lg:ps-10">
								<KeystoneArchInstrument />
							</div>
						</div>
					</section>

					{/* Section 01 — Problem */}
					<MeaningBroadsheet />

					{/* Section 02 — How It Works */}
					<HowItWorksSection />

					{/* Interactive Product Showcase */}
					<KeystoneUiShowcase />

					{/* Velocity Ticker */}
					<StructuralTicker />

					{/* Section 03 — Sample Live Workspace Trace */}
					<LiveExecutionStrip />

					{/* Section 04 — Use Cases Table */}
					<UseCasesSection />

					{/* Section 05 — Security, Ownership & Accountability */}
					<ArchitectureScrollytelling />

					{/* Section 06 — Visible FAQ Blocks (Matched 1:1 with JSON-LD) */}
					<FaqSection />
				</main>

				{/* Section 07 — Closing CTA & Colophon */}
				<LandingFooter onNavigateSection={scrollToSection} />
			</div>
		</MotionConfig>
	);
}
