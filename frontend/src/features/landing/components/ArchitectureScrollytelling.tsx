'use client';

import { motion, useScroll, useSpring } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { useHydratedReducedMotion } from '@/src/features/landing/hooks/useHydratedReducedMotion';
import { useI18n } from '@/src/i18n/I18nProvider';
import { cn } from '@/src/lib/utils';

function VectorStageGraphic({
	activeIndex,
	title,
}: {
	activeIndex: number;
	title: string;
}) {
	const shouldReduceMotion = useHydratedReducedMotion();

	return (
		<div dir="ltr">
			<svg
				viewBox="0 0 540 400"
				className="w-full h-auto overflow-visible"
				role="img"
				aria-label={`Architectural schematic for ${title}`}
			>
				{/* Precision Frame Baseline */}
				<line
					x1="20"
					y1="360"
					x2="520"
					y2="360"
					stroke="currentColor"
					strokeOpacity="0.16"
				/>
				<line
					x1="270"
					y1="24"
					x2="270"
					y2="360"
					stroke="currentColor"
					strokeOpacity="0.08"
					strokeDasharray="3 5"
				/>

				{/* Stage 0 — Multi-Provider Routing Hub */}
				{activeIndex === 0 && (
					<motion.g
						key="stage-0"
						initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ duration: 0.45 }}
					>
						{[
							{ y: 95, label: 'OPENAI · COMPANY KEYS' },
							{ y: 165, label: 'ANTHROPIC · CLAUDE' },
							{ y: 235, label: 'XAI · GROK' },
							{ y: 305, label: 'PRIVATE SERVER' },
						].map((node, i) => (
							<g key={node.label}>
								<text
									x="40"
									y={node.y + 4}
									className="fill-current opacity-70 font-mono text-[10.5px] tracking-wider"
								>
									{node.label}
								</text>
								<motion.path
									d={`M 205 ${node.y} C 255 ${node.y}, 265 200, 325 200`}
									fill="none"
									stroke={i === 1 || i === 3 ? '#1D4ED8' : 'currentColor'}
									strokeOpacity={i === 1 || i === 3 ? 0.9 : 0.35}
									strokeWidth={i === 1 || i === 3 ? 1.6 : 1}
									initial={shouldReduceMotion ? false : { pathLength: 0 }}
									animate={{ pathLength: 1 }}
									transition={{ duration: 0.7, delay: i * 0.08 }}
								/>
							</g>
						))}
						<polygon
							points="335,172 395,172 385,228 345,228"
							fill="rgba(29, 78, 216, 0.16)"
							stroke="#1D4ED8"
							strokeWidth="1.5"
						/>
						<text
							x="365"
							y="204"
							textAnchor="middle"
							className="fill-[#1D4ED8] dark:fill-[#6E9BFF] font-mono text-[10px] tracking-[0.16em]"
						>
							ROUTER
						</text>
						<line
							x1="392"
							y1="200"
							x2="490"
							y2="200"
							stroke="#1D4ED8"
							strokeWidth="1.5"
						/>
						<text
							x="490"
							y="190"
							textAnchor="end"
							className="fill-current opacity-70 font-mono text-[10px]"
						>
							LIVE ANSWER
						</text>
					</motion.g>
				)}

				{/* Stage 1 — Strict Tenant Bulkheads */}
				{activeIndex === 1 && (
					<motion.g
						key="stage-1"
						initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ duration: 0.45 }}
					>
						{[
							{ x: 65, org: 'COMPANY A', active: false },
							{ x: 215, org: 'COMPANY B (ACTIVE)', active: true },
							{ x: 365, org: 'COMPANY C', active: false },
						].map((col, idx) => (
							<g key={col.org}>
								<text
									x={col.x + 55}
									y="72"
									textAnchor="middle"
									className={cn(
										'font-mono text-[10.5px] tracking-widest',
										col.active
											? 'fill-[#1D4ED8] dark:fill-[#6E9BFF] font-semibold'
											: 'fill-current opacity-45',
									)}
								>
									{col.org}
								</text>
								<line
									x1={col.x}
									y1="92"
									x2={col.x + 110}
									y2="92"
									stroke={col.active ? '#1D4ED8' : 'currentColor'}
									strokeOpacity={col.active ? 0.9 : 0.22}
								/>
								{[0, 1, 2, 3].map((row) => (
									<line
										key={row}
										x1={col.x + 14}
										y1={132 + row * 44}
										x2={col.x + 96}
										y2={132 + row * 44}
										stroke={col.active ? '#1D4ED8' : 'currentColor'}
										strokeWidth={col.active ? 2 : 1}
										strokeOpacity={col.active ? 0.85 : 0.18}
									/>
								))}
								{idx < 2 && (
									<line
										x1={col.x + 130}
										y1="56"
										x2={col.x + 130}
										y2="328"
										stroke="currentColor"
										strokeWidth="1.25"
										strokeOpacity="0.28"
									/>
								)}
							</g>
						))}
						<text
							x="270"
							y="340"
							textAnchor="middle"
							className="fill-current opacity-60 font-mono text-[10px] tracking-[0.16em]"
						>
							ISOLATED COMPANY STORAGE · ZERO FILE MIXING
						</text>
					</motion.g>
				)}

				{/* Stage 2 — Dual-Mode PDF Document Slicing */}
				{activeIndex === 2 && (
					<motion.g
						key="stage-2"
						initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ duration: 0.45 }}
					>
						<rect
							x="70"
							y="72"
							width="145"
							height="220"
							fill="none"
							stroke="currentColor"
							strokeOpacity="0.4"
						/>
						{[0, 1, 2, 3, 4].map((row) => (
							<line
								key={row}
								x1="88"
								y1={110 + row * 34}
								x2="196"
								y2={110 + row * 34}
								stroke="currentColor"
								strokeOpacity="0.25"
								strokeDasharray={row % 2 === 0 ? undefined : '4 4'}
							/>
						))}
						<text
							x="142"
							y="54"
							textAnchor="middle"
							className="fill-current opacity-65 font-mono text-[10px] tracking-widest"
						>
							COMPANY DOCUMENTS
						</text>

						{[0, 1, 2, 3].map((idx) => (
							<motion.g
								key={idx}
								initial={shouldReduceMotion ? false : { x: -12, opacity: 0 }}
								animate={{ x: 0, opacity: 1 }}
								transition={{ delay: idx * 0.09, duration: 0.4 }}
							>
								<line
									x1="215"
									y1={118 + idx * 42}
									x2="310"
									y2={118 + idx * 42}
									stroke="#1D4ED8"
									strokeOpacity="0.6"
								/>
								<line
									x1="315"
									y1={118 + idx * 42}
									x2="470"
									y2={118 + idx * 42}
									stroke="#1D4ED8"
									strokeWidth="2"
								/>
								<text
									x="315"
									y={109 + idx * 42}
									className="fill-current opacity-70 font-mono text-[9.5px] tracking-wider"
								>
									SECTION 0{idx + 1} ·{' '}
									{idx % 2 === 0 ? 'TABLES & LAYOUT' : 'TEXT PASSAGE'}
								</text>
							</motion.g>
						))}
					</motion.g>
				)}

				{/* Stage 3 — Native Reasoning & Output Equilibrium */}
				{activeIndex === 3 && (
					<motion.g
						key="stage-3"
						initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ duration: 0.45 }}
					>
						<text
							x="60"
							y="96"
							className="fill-[#1D4ED8] dark:fill-[#6E9BFF] font-mono text-[10.5px] tracking-[0.18em]"
						>
							01 · STEP-BY-STEP CHECK
						</text>
						<motion.path
							d="M 60 150 Q 130 112 200 150 T 340 150 T 480 150"
							fill="none"
							stroke="#1D4ED8"
							strokeWidth="1.5"
							initial={shouldReduceMotion ? false : { pathLength: 0 }}
							animate={{ pathLength: 1 }}
							transition={{ duration: 0.9 }}
						/>

						<line
							x1="270"
							y1="178"
							x2="270"
							y2="232"
							stroke="currentColor"
							strokeOpacity="0.3"
							strokeDasharray="3 4"
						/>

						<text
							x="60"
							y="256"
							className="fill-current opacity-80 font-mono text-[10.5px] tracking-[0.18em]"
						>
							02 · CITED EXECUTIVE ANSWER
						</text>
						{[0, 1, 2].map((row) => (
							<motion.line
								key={row}
								x1="60"
								y1={282 + row * 22}
								x2={row === 2 ? 360 : 480}
								y2={282 + row * 22}
								stroke="currentColor"
								strokeWidth="2"
								strokeOpacity={0.78 - row * 0.18}
								initial={shouldReduceMotion ? false : { scaleX: 0 }}
								animate={{ scaleX: 1 }}
								transition={{ delay: 0.2 + row * 0.1, duration: 0.45 }}
								style={{ transformOrigin: '60px 0px' }}
							/>
						))}
					</motion.g>
				)}
			</svg>
		</div>
	);
}

export default function ArchitectureScrollytelling() {
	const [activeIndex, setActiveIndex] = useState(0);
	const containerRef = useRef<HTMLElement>(null);
	const chapterRefs = useRef<Array<HTMLDivElement | null>>([]);
	const { t } = useI18n();

	const { scrollYProgress } = useScroll({
		target: containerRef,
		offset: ['start center', 'end center'],
	});
	const scaleY = useSpring(scrollYProgress, {
		stiffness: 180,
		damping: 30,
		restDelta: 0.001,
	});

	useEffect(() => {
		const els = chapterRefs.current.filter(
			(el): el is HTMLDivElement => el !== null,
		);
		if (els.length === 0) return;

		const observer = new IntersectionObserver(
			(entries) => {
				for (const entry of entries) {
					if (entry.isIntersecting) {
						const idx = Number(entry.target.getAttribute('data-index'));
						if (!Number.isNaN(idx)) setActiveIndex(idx);
					}
				}
			},
			{ rootMargin: '-40% 0px -45% 0px', threshold: 0 },
		);

		for (const el of els) observer.observe(el);
		return () => observer.disconnect();
	}, []);

	const chapters = t.architecture.chapters;
	const activeChapter = chapters[activeIndex] ?? chapters[0];

	return (
		<section
			id="security"
			ref={containerRef}
			className="scroll-mt-14 border-b border-[#141413]/12 dark:border-white/10"
		>
			<div className="mx-auto max-w-[1400px] px-5 py-20 sm:px-8 lg:px-12 lg:py-28">
				{/* Section Heading */}
				<div className="mb-14 max-w-3xl">
					<p className="font-mono text-[11px] tracking-[0.2em] rtl:tracking-normal uppercase text-[#1D4ED8] dark:text-[#4F83FF]">
						{t.architecture.eyebrow}
					</p>
					<h2 className="mt-3 font-display text-3xl sm:text-4xl lg:text-[2.85rem] font-semibold leading-[1.12] tracking-[-0.02em] rtl:tracking-normal text-[#141413] dark:text-[#F2F4F7]">
						{t.architecture.headline}
					</h2>
				</div>

				{/* Asymmetric Scrollytelling Columns */}
				<div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-16">
					{/* Start Scrollable Chapter Steps */}
					<div className="relative lg:col-span-6">
						{/* Vertical Scroll-Scrubbed Track */}
						<div
							aria-hidden="true"
							className="hidden sm:block absolute start-0 top-0 bottom-0 w-px bg-[#141413]/12 dark:bg-white/10"
						>
							<motion.div
								style={{ scaleY, transformOrigin: 'top' }}
								className="h-full w-full bg-[#1D4ED8] dark:bg-[#4F83FF]"
							/>
						</div>

						<div className="space-y-14 sm:ps-8 lg:space-y-20 lg:py-6">
							{chapters.map((chapter, idx) => {
								const isCurrent = idx === activeIndex;
								return (
									<div
										key={chapter.id}
										ref={(el) => {
											chapterRefs.current[idx] = el;
										}}
										data-index={idx}
										onClick={() => setActiveIndex(idx)}
										className={cn(
											'cursor-pointer transition-opacity duration-300',
											isCurrent
												? 'opacity-100'
												: 'opacity-45 hover:opacity-75',
										)}
									>
										<p className="font-mono text-[11px] tracking-[0.18em] rtl:tracking-normal uppercase text-[#1D4ED8] dark:text-[#4F83FF]">
											{chapter.index} / {t.architecture.invariantPrefix}
										</p>
										<h3 className="mt-2 font-display text-2xl sm:text-[1.75rem] font-semibold leading-snug text-[#141413] dark:text-[#F2F4F7]">
											{chapter.title}
										</h3>
										<p className="mt-3 text-[15px] leading-[1.7] text-[#141413]/75 dark:text-white/75">
											{chapter.summary}
										</p>
										<p className="mt-4 border-t border-[#141413]/10 pt-3 font-mono text-[11px] tracking-wide rtl:tracking-normal text-[#141413]/55 dark:border-white/10 dark:text-white/50">
											{chapter.invariant}
										</p>
									</div>
								);
							})}
						</div>
					</div>

					{/* End Sticky Morphing Vector Instrument */}
					<div className="lg:col-span-6">
						<div className="lg:sticky lg:top-24 border-t border-[#141413]/12 pt-6 dark:border-white/10">
							<div className="flex items-center justify-between gap-4 mb-4">
								<span className="font-mono text-[10.5px] uppercase tracking-[0.18em] rtl:tracking-normal text-[#1D4ED8] dark:text-[#4F83FF]">
									{t.architecture.plateLabel} {activeChapter.index} ·{' '}
									{activeChapter.title}
								</span>
								<div className="flex items-center gap-2">
									{chapters.map((ch, idx) => (
										<button
											key={ch.id}
											type="button"
											onClick={() => setActiveIndex(idx)}
											aria-label={`${t.architecture.inspectAriaPrefix} ${ch.title}`}
											className={cn(
												'h-1.5 transition-all cursor-pointer',
												idx === activeIndex
													? 'w-6 bg-[#1D4ED8] dark:bg-[#4F83FF]'
													: 'w-2 bg-[#141413]/20 dark:bg-white/20',
											)}
										/>
									))}
								</div>
							</div>

							<VectorStageGraphic
								activeIndex={activeIndex}
								title={activeChapter.title}
							/>
						</div>
					</div>
				</div>
			</div>
		</section>
	);
}
