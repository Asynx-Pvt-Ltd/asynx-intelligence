'use client';

import { MotionConfig } from 'framer-motion';
import { ArrowDownRight } from 'lucide-react';
import Link from 'next/link';
import ArchitectureScrollytelling from '@/src/features/landing/components/ArchitectureScrollytelling';
import KeystoneArchInstrument from '@/src/features/landing/components/KeystoneArchInstrument';
import LandingFooter from '@/src/features/landing/components/LandingFooter';
import LandingMasthead from '@/src/features/landing/components/LandingMasthead';
import LiveExecutionStrip from '@/src/features/landing/components/LiveExecutionStrip';
import MeaningBroadsheet from '@/src/features/landing/components/MeaningBroadsheet';
import StructuralTicker from '@/src/features/landing/components/StructuralTicker';
import { useLenisScroll } from '@/src/features/landing/hooks/useLenisScroll';

export default function LandingPage() {
	const { scrollToSection } = useLenisScroll();

	return (
		<MotionConfig reducedMotion="user">
			<div
				id="top"
				className="min-h-screen bg-[#F7F5F0] text-[#141413] dark:bg-[#0B0D12] dark:text-[#F2F4F7] selection:bg-[#1D4ED8]/15"
			>
			<LandingMasthead onNavigateSection={scrollToSection} />

			<main>
				{/* Chapter 01 — Editorial Broadsheet Hero + Interactive Arch Instrument */}
				<section className="mx-auto max-w-[1400px] px-5 pt-12 pb-16 sm:px-8 lg:px-12 lg:pt-20 lg:pb-24">
					<div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-0 items-center">
						{/* Left Column — Editorial Thesis */}
						<div className="lg:col-span-5 lg:border-r lg:border-[#141413]/12 lg:pr-10 dark:lg:border-white/10">
							<p className="font-mono text-[11px] tracking-[0.2em] uppercase text-[#1D4ED8] dark:text-[#4F83FF]">
								ASYNX ENGINEERING · ENTERPRISE AI WORKSPACE
							</p>
							<h1 className="mt-4 font-serif text-[2.4rem] sm:text-5xl lg:text-[3.35rem] font-normal leading-[1.06] tracking-[-0.025em] text-[#141413] dark:text-[#F2F4F7]">
								The central stone that locks enterprise AI into equilibrium.
							</h1>
							<p className="mt-5 text-[15.5px] leading-[1.7] text-[#141413]/75 dark:text-white/75">
								In masonry, an arch leans toward collapse until a single wedge
								— the <strong className="font-medium text-[#141413] dark:text-white">keystone</strong> — drops into the crown.
								Keystone unites frontier and self-hosted models, org-isolated
								PGVector retrieval, and encrypted BYOK custody into one
								governed system.
							</p>

							<div className="mt-8 flex flex-wrap items-center gap-4">
								<Link
									href="/sign-up"
									className="inline-flex h-10.5 items-center rounded-[2px] bg-[#141413] px-5 text-[13px] font-medium tracking-wide text-[#F7F5F0] hover:bg-[#1D4ED8] dark:bg-[#4F83FF] dark:text-white dark:hover:bg-[#3B6FE8] transition-colors"
								>
									Start Evaluating
								</Link>
								<button
									type="button"
									onClick={() => scrollToSection('#live-trace')}
									className="inline-flex h-10.5 items-center gap-1.5 border-b border-[#141413]/30 px-1 text-[13px] font-medium text-[#141413]/85 hover:border-[#1D4ED8] hover:text-[#1D4ED8] dark:border-white/30 dark:text-white/85 dark:hover:border-[#4F83FF] dark:hover:text-[#6E9BFF] transition-colors cursor-pointer"
								>
									<span>Inspect Live Trace</span>
									<ArrowDownRight className="h-3.5 w-3.5" />
								</button>
							</div>

							<p className="mt-8 border-t border-[#141413]/12 pt-4 font-mono text-[11px] leading-relaxed text-[#141413]/55 dark:border-white/10 dark:text-white/50">
								Multi-tenant Clerk &amp; BFF isolation · Managed Sandbox, Cloud
								BYOK, or Private Self-Hosted MLX / vLLM
							</p>
						</div>

						{/* Right Column — Scroll-Driven Keystone Arch Diagram */}
						<div className="lg:col-span-7 lg:pl-10">
							<KeystoneArchInstrument />
						</div>
					</div>
				</section>

				{/* Chapter 02 — Velocity-Coupled Kinetic Ticker */}
				<StructuralTicker />

				{/* Chapter 03 — Dictionary Etymology & Structural Collapse Toggle */}
				<MeaningBroadsheet />

				{/* Chapter 04 — Full-Bleed Obsidian Live Execution Instrument */}
				<LiveExecutionStrip />

				{/* Chapter 05 — Pinned Scrollytelling Structural Guarantees */}
				<ArchitectureScrollytelling />
			</main>

			{/* Chapter 06 + Architectural Colophon */}
			<LandingFooter onNavigateSection={scrollToSection} />
			</div>
		</MotionConfig>
	);
}
