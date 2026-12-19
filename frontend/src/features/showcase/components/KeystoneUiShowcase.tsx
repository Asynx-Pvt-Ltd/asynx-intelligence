'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Lock, ShieldCheck } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { useHydratedReducedMotion } from '@/src/features/landing/hooks/useHydratedReducedMotion';
import { useI18n } from '@/src/i18n/I18nProvider';
import { cn } from '@/src/lib/utils';

export default function KeystoneUiShowcase() {
	const { t } = useI18n();
	const shouldReduceMotion = useHydratedReducedMotion();
	const [activeTabId, setActiveTabId] = useState<'chat' | 'models' | 'settings'>(
		'chat',
	);

	const activeTab =
		t.showcase.tabs.find((tab) => tab.id === activeTabId) ?? t.showcase.tabs[0];

	return (
		<section
			id="showcase"
			className="scroll-mt-14 border-t border-[#141413]/12 bg-[#F2EFE8]/65 dark:border-white/10 dark:bg-[#0F1219]/70"
		>
			<div className="mx-auto max-w-[1400px] px-5 py-16 sm:px-8 lg:px-12 lg:py-24">
				{/* Concise Header + Interactive Tab Switcher */}
				<div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
					<div className="max-w-2xl">
						<p className="font-mono text-[11px] tracking-[0.2em] rtl:tracking-normal uppercase text-[#1D4ED8] dark:text-[#4F83FF]">
							{t.showcase.eyebrow}
						</p>
						<h2 className="mt-2.5 font-display text-2xl sm:text-3xl lg:text-[2.35rem] font-semibold leading-[1.15] tracking-[-0.02em] text-[#141413] dark:text-[#F2F4F7]">
							{t.showcase.headline}
						</h2>
						<p className="mt-2.5 text-[14.5px] leading-relaxed text-[#141413]/70 dark:text-white/70">
							{t.showcase.subheadline}
						</p>
					</div>

					{/* Interactive Surface Tabs */}
					<div
						role="tablist"
						aria-label={t.showcase.eyebrow}
						className="inline-flex flex-wrap items-center gap-2 border border-[#141413]/12 bg-[#FAF9F7] p-1 rounded-[4px] dark:border-white/12 dark:bg-[#13161C]"
					>
						{t.showcase.tabs.map((tab) => {
							const active = tab.id === activeTab.id;
							return (
								<button
									key={tab.id}
									type="button"
									role="tab"
									aria-selected={active}
									onClick={() => setActiveTabId(tab.id)}
									className={cn(
										'px-3.5 py-2 text-[12px] font-medium rounded-[2px] transition-colors cursor-pointer text-start',
										active
											? 'bg-[#141413] text-[#F7F5F0] dark:bg-[#4F83FF] dark:text-white'
											: 'text-[#141413]/70 hover:text-[#141413] dark:text-white/65 dark:hover:text-white',
									)}
								>
									{tab.label}
								</button>
							);
						})}
					</div>
				</div>

				{/* Framed Real Product UI Window inside Architectural Studio Stage */}
				<div className="relative mt-8 overflow-hidden rounded-[8px] border border-[#141413]/14 bg-white shadow-[0_24px_60px_-16px_rgba(20,22,26,0.14)] dark:border-white/12 dark:bg-[#13161C] dark:shadow-[0_28px_72px_-16px_rgba(0,0,0,0.82)]">
					{/* Sleek macOS Window Chrome (forced LTR for traffic lights & URL) */}
					<div
						dir="ltr"
						className="flex flex-wrap items-center justify-between gap-3 border-b border-[#141413]/10 bg-[#F7F5F0] px-4 py-2.5 dark:border-white/10 dark:bg-[#101319]"
					>
						<div className="flex items-center gap-1.5">
							<span className="h-2.5 w-2.5 rounded-full bg-[#141413]/15 dark:bg-white/15" />
							<span className="h-2.5 w-2.5 rounded-full bg-[#141413]/15 dark:bg-white/15" />
							<span className="h-2.5 w-2.5 rounded-full bg-[#141413]/15 dark:bg-white/15" />
						</div>

						<div className="inline-flex items-center gap-1.5 rounded-[3px] border border-[#141413]/10 bg-white/80 px-3 py-1 font-mono text-[11px] text-[#141413]/65 dark:border-white/10 dark:bg-[#161A22] dark:text-white/60">
							<Lock className="h-3 w-3 text-[#1D4ED8] dark:text-[#4F83FF]" />
							<span>keystone.asynx.in/workspace</span>
						</div>

						<span className="font-mono text-[10.5px] uppercase tracking-wider text-[#1D4ED8] dark:text-[#6E9BFF]">
							{activeTab.badge}
						</span>
					</div>

					{/* Recessed Matte Studio Stage with Elevated Screenshot Bezel */}
					<div className="relative overflow-hidden bg-[#EFECE5] p-3 sm:p-5 lg:p-7 dark:bg-[#080A0F]">
						{/* Subtle dot matrix & overhead cobalt studio glow */}
						<div
							aria-hidden="true"
							className="pointer-events-none absolute inset-0 opacity-45 dark:opacity-25"
							style={{
								backgroundImage:
									'radial-gradient(circle at 1px 1px, rgba(20,20,19,0.12) 0.75px, transparent 0)',
								backgroundSize: '18px 18px',
							}}
						/>
						<div
							aria-hidden="true"
							className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_75%_55%_at_50%_0%,rgba(29,78,216,0.08),transparent_70%)] dark:bg-[radial-gradient(ellipse_75%_55%_at_50%_0%,rgba(79,131,255,0.14),transparent_70%)]"
						/>

						{/* Architectural corner calibration ticks */}
						<span
							aria-hidden="true"
							className="pointer-events-none absolute start-2.5 top-2.5 h-3 w-3 border-s border-t border-[#141413]/20 dark:border-white/20"
						/>
						<span
							aria-hidden="true"
							className="pointer-events-none absolute end-2.5 top-2.5 h-3 w-3 border-e border-t border-[#141413]/20 dark:border-white/20"
						/>
						<span
							aria-hidden="true"
							className="pointer-events-none absolute bottom-2.5 start-2.5 h-3 w-3 border-b border-s border-[#141413]/20 dark:border-white/20"
						/>
						<span
							aria-hidden="true"
							className="pointer-events-none absolute bottom-2.5 end-2.5 h-3 w-3 border-b border-e border-[#141413]/20 dark:border-white/20"
						/>

						<AnimatePresence mode="wait" initial={false}>
							<motion.div
								key={activeTab.id}
								initial={
									shouldReduceMotion ? false : { opacity: 0.3, y: 8, scale: 0.994 }
								}
								animate={{ opacity: 1, y: 0, scale: 1 }}
								exit={
									shouldReduceMotion
										? undefined
										: { opacity: 0.3, y: -6, scale: 0.996 }
								}
								transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
								className="group relative mx-auto w-full overflow-hidden rounded-[6px] border border-[#141413]/14 bg-white shadow-[0_22px_50px_-14px_rgba(20,22,26,0.2),0_4px_14px_-4px_rgba(20,22,26,0.08)] ring-1 ring-white/80 transition-transform duration-500 ease-out hover:-translate-y-0.5 dark:border-white/14 dark:bg-[#0C0E12] dark:ring-white/10 dark:shadow-[0_28px_72px_-14px_rgba(0,0,0,0.88)]"
							>
								{/* Top specular bezel edge */}
								<div
									aria-hidden="true"
									className="pointer-events-none absolute inset-x-0 top-0 z-10 h-px bg-gradient-to-r from-transparent via-white/85 to-transparent dark:via-white/30"
								/>
								<Image
									src={activeTab.imageSrc}
									alt={activeTab.label}
									width={1440}
									height={1000}
									sizes="(max-width: 1024px) 100vw, 1300px"
									className="block w-full h-auto"
								/>
							</motion.div>
						</AnimatePresence>
					</div>

					{/* Minimal Caption + Compliance / Custody Strip */}
					<div className="flex flex-col gap-3 border-t border-[#141413]/10 bg-[#FAF9F7] px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between dark:border-white/10 dark:bg-[#101319]">
						<p className="text-[13px] text-[#141413]/80 dark:text-white/80">
							{activeTab.caption}
						</p>
						<div className="inline-flex items-center gap-2 font-mono text-[11px] text-[#1D4ED8] dark:text-[#8BB0FF] shrink-0">
							<ShieldCheck className="h-3.5 w-3.5 shrink-0" />
							<span>{t.showcase.custodyStrip}</span>
						</div>
					</div>
				</div>

				{/* Deployment Posture Parity Strip + Direct Demo Link */}
				<div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
					<div className="flex flex-wrap items-center gap-2">
						{t.showcase.postureBar.map((posture) => (
							<span
								key={posture}
								className="inline-flex items-center border border-[#141413]/14 bg-white/70 px-2.5 py-1 font-mono text-[11px] text-[#141413]/75 rounded-[2px] dark:border-white/12 dark:bg-[#13161C] dark:text-white/75"
							>
								{posture}
							</span>
						))}
					</div>

					<div className="flex items-center gap-2 text-[13px] text-[#141413]/70 dark:text-white/70">
						<span>{t.showcase.contactPrompt}</span>
						<Link
							href="/contact"
							className="inline-flex items-center gap-1 font-medium text-[#1D4ED8] hover:underline underline-offset-4 dark:text-[#6E9BFF]"
						>
							<span>{t.showcase.contactLink}</span>
							<ArrowRight className="h-3.5 w-3.5 rtl:scale-x-[-1]" />
						</Link>
					</div>
				</div>
			</div>
		</section>
	);
}
