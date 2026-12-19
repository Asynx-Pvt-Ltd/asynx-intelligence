'use client';

import { motion } from 'framer-motion';
import { useState } from 'react';
import { useHydratedReducedMotion } from '@/src/features/landing/hooks/useHydratedReducedMotion';
import { useI18n } from '@/src/i18n/I18nProvider';
import { cn } from '@/src/lib/utils';

export default function MeaningBroadsheet() {
	const [keystoneRemoved, setKeystoneRemoved] = useState(false);
	const shouldReduceMotion = useHydratedReducedMotion();
	const { t } = useI18n();

	return (
		<section
			id="why-keystone"
			className="scroll-mt-14 border-b border-[#141413]/12 dark:border-white/10"
		>
			<div className="mx-auto max-w-[1400px] px-5 py-20 sm:px-8 lg:px-12 lg:py-28">
				{/* Editorial Section Header */}
				<div className="mb-12 max-w-3xl">
					<p className="font-mono text-[11px] tracking-[0.2em] rtl:tracking-normal uppercase text-[#1D4ED8] dark:text-[#4F83FF]">
						{t.meaning.eyebrow}
					</p>
					<h2 className="mt-3 font-display text-3xl sm:text-4xl lg:text-[2.85rem] font-semibold leading-[1.12] tracking-[-0.02em] rtl:tracking-normal text-[#141413] dark:text-[#F2F4F7]">
						{t.meaning.headline}
					</h2>
				</div>

				{/* Two-Column Editorial Broadsheet Split with Central 1px Hairline */}
				<div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-0">
					{/* Start Column: Dictionary & Interactive Structural Stress Toggle */}
					<div className="lg:col-span-6 lg:border-e lg:border-[#141413]/12 lg:pe-12 dark:lg:border-white/10">
						{/* Dictionary Lockup */}
						<div className="border-t border-[#141413]/12 pt-6 dark:border-white/10">
							<div className="flex flex-wrap items-baseline gap-3">
								<span
									dir="ltr"
									className="font-display text-2xl sm:text-[1.75rem] font-semibold text-[#141413] dark:text-[#F2F4F7]"
								>
									{t.meaning.word}
								</span>
								<span
									dir="ltr"
									className="font-mono text-[12px] text-[#141413]/55 dark:text-white/50"
								>
									{t.meaning.phonetic}
								</span>
								<span className="font-mono text-[11px] uppercase tracking-widest rtl:tracking-normal text-[#1D4ED8] dark:text-[#4F83FF]">
									{t.meaning.partOfSpeech}
								</span>
							</div>
							<p className="mt-3 text-[15px] leading-relaxed text-[#141413]/80 dark:text-white/80">
								{t.meaning.definition}
							</p>
						</div>

						{/* Interactive Structural Stress Simulation */}
						<div className="mt-10 border-t border-[#141413]/12 pt-6 dark:border-white/10">
							<div className="flex flex-wrap items-center justify-between gap-3">
								<span className="font-mono text-[10.5px] tracking-[0.16em] rtl:tracking-normal uppercase text-[#141413]/55 dark:text-white/55">
									{t.meaning.simLabel}
								</span>
								<button
									type="button"
									onClick={() => setKeystoneRemoved((prev) => !prev)}
									aria-pressed={keystoneRemoved}
									className={cn(
										'inline-flex items-center gap-2 border px-3 py-1.5 font-mono text-[11px] tracking-wide rtl:tracking-normal transition-colors cursor-pointer rounded-[2px]',
										keystoneRemoved
											? 'border-[#B91C1C]/50 text-[#B91C1C] bg-[#B91C1C]/6 dark:border-red-400/50 dark:text-red-300 dark:bg-red-500/10'
											: 'border-[#141413]/25 text-[#141413] hover:border-[#1D4ED8] dark:border-white/25 dark:text-white dark:hover:border-[#4F83FF]',
									)}
								>
									<span
										className={cn(
											'h-1.5 w-1.5 rounded-full',
											keystoneRemoved
												? 'bg-[#B91C1C] dark:bg-red-400'
												: 'bg-[#1D4ED8] dark:bg-[#4F83FF]',
										)}
									/>
									{keystoneRemoved
										? t.meaning.restoreBtn
										: t.meaning.simulateBtn}
								</button>
							</div>

							{/* Interactive Wireframe Diagram */}
							<div className="mt-6" dir="ltr">
								<svg
									viewBox="0 0 460 175"
									className="w-full h-auto overflow-visible"
									role="img"
									aria-label={t.meaning.archAria}
								>
									<line
										x1="20"
										y1="150"
										x2="440"
										y2="150"
										stroke="currentColor"
										strokeOpacity="0.18"
									/>
									{/* Left Span */}
									<motion.g
										animate={
											keystoneRemoved && !shouldReduceMotion
												? { x: -24, y: 8, rotate: -6 }
												: { x: 0, y: 0, rotate: 0 }
										}
										transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
										style={{ transformOrigin: '100px 150px' }}
									>
										<path
											d="M 85 150 Q 105 64 198 46 L 204 82 Q 134 94 124 150 Z"
											fill="rgba(125,125,120,0.08)"
											stroke="currentColor"
											strokeOpacity="0.35"
										/>
									</motion.g>

									{/* Right Span */}
									<motion.g
										animate={
											keystoneRemoved && !shouldReduceMotion
												? { x: 24, y: 8, rotate: 6 }
												: { x: 0, y: 0, rotate: 0 }
										}
										transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
										style={{ transformOrigin: '360px 150px' }}
									>
										<path
											d="M 375 150 Q 355 64 262 46 L 256 82 Q 326 94 336 150 Z"
											fill="rgba(125,125,120,0.08)"
											stroke="currentColor"
											strokeOpacity="0.35"
										/>
									</motion.g>

									{/* Center Wedge */}
									<motion.g
										animate={
											keystoneRemoved
												? { y: -30, opacity: 0.18 }
												: { y: 0, opacity: 1 }
										}
										transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
									>
										<polygon
											points="204,36 256,36 248,88 212,88"
											fill="#1D4ED8"
											fillOpacity={keystoneRemoved ? 0.2 : 0.88}
											stroke="#4F83FF"
											strokeWidth="1.2"
										/>
										<text
											x="230"
											y="64"
											textAnchor="middle"
											className="fill-white font-mono text-[8.5px] tracking-[0.16em]"
										>
											{t.meaning.keystoneLabel}
										</text>
									</motion.g>

									<text
										x="230"
										y="168"
										textAnchor="middle"
										className={cn(
											'font-mono text-[10px] tracking-[0.14em] uppercase',
											keystoneRemoved
												? 'fill-[#B91C1C] dark:fill-red-400'
												: 'fill-current opacity-55',
										)}
									>
										{keystoneRemoved
											? t.meaning.statusFailure
											: t.meaning.statusLocked}
									</text>
								</svg>

								{/* Failure Modes Breakdown (Borderless Ledger) */}
								<div
									dir="auto"
									className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 border-t border-[#141413]/12 pt-4 dark:border-white/10"
								>
									{t.meaning.failures.map((failure) => (
										<div key={failure.id} className="space-y-0.5 text-start">
											<p className="font-mono text-[11px] font-medium text-[#B91C1C] dark:text-red-300">
												× {failure.label}
											</p>
											<p className="text-[12px] text-[#141413]/70 dark:text-white/65">
												{failure.note}
											</p>
										</div>
									))}
								</div>
							</div>
						</div>
					</div>

					{/* End Column: Scannable Core Specs & Hairline Invariant Ledger */}
					<div className="lg:col-span-6 lg:ps-12 flex flex-col justify-between space-y-10">
						<ul className="space-y-3 border-t border-[#141413]/12 pt-6 dark:border-white/10">
							{t.meaning.specs.map((spec) => (
								<li
									key={spec}
									className="flex items-center gap-3 text-[15px] font-medium text-[#141413]/85 dark:text-white/85"
								>
									<span
										aria-hidden="true"
										className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#1D4ED8] dark:bg-[#4F83FF]"
									/>
									<span>{spec}</span>
								</li>
							))}
						</ul>

						{/* Hairline Invariant Table (No Cards) */}
						<div className="divide-y divide-[#141413]/12 border-y border-[#141413]/12 dark:divide-white/10 dark:border-white/10">
							{t.meaning.invariants.map((row) => (
								<div
									key={row.key}
									className="flex items-baseline justify-between gap-4 py-3.5"
								>
									<span className="font-mono text-[11px] uppercase tracking-wider rtl:tracking-normal text-[#141413]/55 dark:text-white/50">
										{row.key}
									</span>
									<span className="text-[13px] font-medium text-[#141413] dark:text-white text-end">
										{row.value}
									</span>
								</div>
							))}
						</div>
					</div>
				</div>
			</div>
		</section>
	);
}
