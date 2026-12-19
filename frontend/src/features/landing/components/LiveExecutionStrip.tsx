'use client';

import { motion } from 'framer-motion';
import { ArrowUpRight, Play } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import type {
	DeploymentPostureId,
	ParserModeId,
} from '@/src/features/landing/data/landingContent';
import { useHydratedReducedMotion } from '@/src/features/landing/hooks/useHydratedReducedMotion';
import { useI18n } from '@/src/i18n/I18nProvider';
import { cn } from '@/src/lib/utils';

export default function LiveExecutionStrip() {
	const { t } = useI18n();
	const [postureId, setPostureId] = useState<DeploymentPostureId>('byok');
	const [parserMode, setParserMode] = useState<ParserModeId>('quality');
	const [scenarioId, setScenarioId] = useState<string>('brief');
	const [traceStep, setTraceStep] = useState(3);
	const replayTimersRef = useRef<number[]>([]);
	const shouldReduceMotion = useHydratedReducedMotion();

	const posture =
		t.liveExecution.postures.find((p) => p.id === postureId) ??
		t.liveExecution.postures[0];
	const scenario =
		t.liveExecution.scenarios.find((s) => s.id === scenarioId) ??
		t.liveExecution.scenarios[0];

	const clearReplayTimers = () => {
		for (const id of replayTimersRef.current) {
			window.clearTimeout(id);
		}
		replayTimersRef.current = [];
	};

	useEffect(() => clearReplayTimers, []);

	const triggerReplay = () => {
		clearReplayTimers();
		if (shouldReduceMotion) {
			setTraceStep(3);
			return;
		}
		setTraceStep(1);
		replayTimersRef.current = [
			window.setTimeout(() => setTraceStep(2), 380),
			window.setTimeout(() => setTraceStep(3), 820),
		];
	};

	return (
		<section
			id="live-trace"
			className="scroll-mt-14 border-b border-white/10 bg-[#0B0E14] text-[#F2F4F7]"
		>
			<div className="mx-auto max-w-[1400px] px-5 py-20 sm:px-8 lg:px-12 lg:py-28">
				{/* Top Editorial Row */}
				<div className="border-b border-white/12 pb-8">
					<div className="flex flex-wrap items-center gap-3">
						<p className="font-mono text-[11px] tracking-[0.2em] rtl:tracking-normal uppercase text-[#6E9BFF]">
							{t.liveExecution.eyebrow}
						</p>
						<span className="inline-flex items-center border border-[#4F83FF]/40 bg-[#4F83FF]/12 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider rtl:tracking-normal text-[#8BB0FF] rounded-[2px]">
							{t.liveExecution.sampleDemoLabel}
						</span>
					</div>
					<h2 className="mt-3 font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-semibold leading-[1.12] tracking-[-0.02em] rtl:tracking-normal text-white max-w-4xl">
						{t.liveExecution.headline}
					</h2>
					<p className="mt-3 max-w-3xl text-[14.5px] leading-relaxed text-white/70">
						{t.liveExecution.subheadline}
					</p>
				</div>

				{/* Hairline Posture Tabs + Parser Mode Switch */}
				<div className="flex flex-col gap-5 border-b border-white/12 py-5 lg:flex-row lg:items-center lg:justify-between">
					<div
						className="flex flex-wrap items-center gap-6 sm:gap-8"
						role="tablist"
						aria-label={t.liveExecution.tablistAria}
					>
						{t.liveExecution.postures.map((item) => {
							const active = item.id === postureId;
							return (
								<button
									key={item.id}
									type="button"
									role="tab"
									aria-selected={active}
									onClick={() => {
										setPostureId(item.id);
										triggerReplay();
									}}
									className={cn(
										'relative pb-2 text-start transition-colors cursor-pointer',
										active
											? 'text-white'
											: 'text-white/50 hover:text-white/80',
									)}
								>
									<span className="block text-[13px] font-medium tracking-wide rtl:tracking-normal">
										{item.label}
									</span>
									{active && (
										<motion.div
											layoutId="landingPostureUnderline"
											className="absolute inset-x-0 bottom-0 h-[2px] bg-[#4F83FF]"
											transition={{ duration: 0.25 }}
										/>
									)}
								</button>
							);
						})}
					</div>

					<div className="flex flex-wrap items-center gap-4">
						<div className="flex items-center gap-2 font-mono text-[11px]">
							<span className="text-white/45 uppercase tracking-wider rtl:tracking-normal">
								{t.liveExecution.pdfParserLabel}
							</span>
							{(['quality', 'speed'] as const).map((mode) => (
								<button
									key={mode}
									type="button"
									onClick={() => {
										setParserMode(mode);
										triggerReplay();
									}}
									aria-pressed={parserMode === mode}
									className={cn(
										'px-2.5 py-1 border transition-colors uppercase cursor-pointer rounded-[2px]',
										parserMode === mode
											? 'border-[#4F83FF] text-[#8BB0FF] bg-[#4F83FF]/10'
											: 'border-white/15 text-white/55 hover:text-white',
									)}
								>
									{t.liveExecution.parserModes[mode]}
								</button>
							))}
						</div>

						<button
							type="button"
							onClick={triggerReplay}
							className="inline-flex items-center gap-1.5 border border-white/20 px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider rtl:tracking-normal text-white/85 hover:border-[#4F83FF] hover:text-white transition-colors cursor-pointer rounded-[2px]"
						>
							<Play className="h-3 w-3 text-[#4F83FF] rtl:scale-x-[-1]" />
							{t.liveExecution.replayBtn}
						</button>
					</div>
				</div>

				{/* Workload Starter Ledger */}
				<div className="grid grid-cols-1 border-b border-white/12 md:grid-cols-3 md:divide-x md:divide-white/12">
					{t.liveExecution.scenarios.map((item, idx) => {
						const active = item.id === scenarioId;
						return (
							<button
								key={item.id}
								type="button"
								onClick={() => {
									setScenarioId(item.id);
									triggerReplay();
								}}
								className={cn(
									'group flex flex-col justify-between gap-2 px-0 py-5 text-start transition-colors cursor-pointer md:px-6 first:md:ps-0 last:md:pe-0',
									idx > 0 && 'border-t border-white/12 md:border-t-0',
									active ? 'text-white' : 'text-white/55 hover:text-white/85',
								)}
							>
								<div className="flex w-full items-center justify-between gap-2">
									<span className="font-mono text-[10.5px] uppercase tracking-[0.16em] rtl:tracking-normal text-[#6E9BFF]">
										0{idx + 1} · {item.label}
									</span>
									<span
										className={cn(
											'h-1.5 w-1.5 rounded-full transition-colors',
											active ? 'bg-[#4F83FF]' : 'bg-white/20',
										)}
									/>
								</div>
								<p
									dir="ltr"
									className="font-mono text-[11px] text-white/55 truncate w-full text-start"
								>
									{item.documentName}
								</p>
								<p className="text-[12.5px] leading-snug line-clamp-1">
									&ldquo;{item.prompt}&rdquo;
								</p>
							</button>
						);
					})}
				</div>

				{/* 3-Column Live Architectural Readout (Hairline Divided) */}
				<div className="grid grid-cols-1 lg:grid-cols-12 lg:divide-x lg:divide-white/12 pt-8 gap-10 lg:gap-0">
					{/* Col 01 — Tenant & Key Boundary */}
					<div className="lg:col-span-3 lg:pe-8 space-y-5">
						<div className="flex items-center justify-between">
							<span className="font-mono text-[10.5px] uppercase tracking-[0.16em] rtl:tracking-normal text-white/50">
								{t.liveExecution.col1Title}
							</span>
							<span className="font-mono text-[10px] text-[#6E9BFF]">
								{traceStep >= 1
									? t.liveExecution.statusActive
									: t.liveExecution.statusQueued}
							</span>
						</div>

						<div className="space-y-3.5 font-mono text-[11.5px]">
							<div className="border-s-2 border-[#4F83FF] ps-3 space-y-1">
								<p className="text-white">{t.liveExecution.clerkVerified}</p>
								<p dir="ltr" className="text-white/55 text-start">
									{t.liveExecution.bffVerify}
								</p>
							</div>
							<div className="border-s-2 border-[#4F83FF]/70 ps-3 space-y-1">
								<p className="text-white text-start">
									Sample Workspace
								</p>
								<p className="text-white/55 text-start">
									{t.liveExecution.signedVia}
								</p>
							</div>
							<div className="border-s-2 border-white/25 ps-3 space-y-1">
								<p className="text-[#8BB0FF]">{posture.credentialStep}</p>
								<p className="text-white/60">{posture.gatewayLabel}</p>
							</div>
						</div>
					</div>

					{/* Col 02 — PGVector Org Retrieval */}
					<div
						className={cn(
							'lg:col-span-4 lg:px-8 space-y-5 transition-opacity duration-300',
							traceStep >= 2 ? 'opacity-100' : 'opacity-35',
						)}
					>
						<div className="flex items-center justify-between">
							<span className="font-mono text-[10.5px] uppercase tracking-[0.16em] rtl:tracking-normal text-white/50">
								{t.liveExecution.col2Title}
							</span>
							<span className="font-mono text-[10px] text-[#6E9BFF]">
								{traceStep >= 2
									? t.liveExecution.statusScoped
									: t.liveExecution.statusIndexing}
							</span>
						</div>

						<div className="space-y-3 font-mono text-[11.5px]">
							<p className="text-white/85">
								{t.liveExecution.sourceLabel}{' '}
								<span dir="ltr" className="text-white inline-block">
									{scenario.documentName}
								</span>
							</p>
							<p className="text-white/60">
								{t.liveExecution.parserLabel}{' '}
								<span className="text-[#8BB0FF] uppercase">
									{t.liveExecution.parserModes[parserMode]}
								</span>
								{' · '}
								{parserMode === 'quality'
									? t.liveExecution.tablesLayout
									: t.liveExecution.rapidChunks}
							</p>
							<p className="text-white/60 border-b border-white/10 pb-3">
								{t.liveExecution.namespaceLabel}{' '}
								<span className="inline-block">
									Sample Company Vault
								</span>
							</p>
						</div>

						{scenario.chunks[0] && (
							<div className="space-y-1">
								<p className="font-mono text-[10.5px] text-[#6E9BFF]">
									{scenario.chunks[0].ref}
								</p>
								<p className="text-[12.5px] leading-relaxed text-white/75">
									{scenario.chunks[0].excerpt}
								</p>
							</div>
						)}
					</div>

					{/* Col 03 — Transparent Reasoning & Output */}
					<div
						className={cn(
							'lg:col-span-5 lg:ps-8 space-y-5 transition-opacity duration-300',
							traceStep >= 3 ? 'opacity-100' : 'opacity-35',
						)}
					>
						<div className="flex items-center justify-between">
							<span className="font-mono text-[10.5px] uppercase tracking-[0.16em] rtl:tracking-normal text-white/50">
								{t.liveExecution.col3Title}
							</span>
							<span className="font-mono text-[10px] text-[#6E9BFF]">
								{traceStep >= 3
									? t.liveExecution.statusComplete
									: t.liveExecution.statusDeliberating}
							</span>
						</div>

						{/* Native Reasoning Inset */}
						<div className="border-s border-[#4F83FF]/50 ps-4 space-y-1.5">
							<p className="font-mono text-[10px] uppercase tracking-widest rtl:tracking-normal text-[#8BB0FF]">
								{t.liveExecution.reasoningTraceLabel}
							</p>
							{scenario.reasoningSteps.map((step) => (
								<p
									key={step}
									className="font-mono text-[11px] leading-relaxed text-white/60"
								>
									› {step}
								</p>
							))}
						</div>

						{/* Grounded Output */}
						<div className="border-t border-white/10 pt-4 space-y-2.5">
							<p className="font-display text-[19px] font-semibold text-white">
								{scenario.outputHeadline}
							</p>
							<ul className="space-y-1.5">
								{scenario.outputBullets.map((bullet) => (
									<li
										key={bullet}
										className="flex items-start gap-2.5 text-[13px] leading-relaxed text-white/80"
									>
										<span
											aria-hidden="true"
											className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#4F83FF]"
										/>
										<span>{bullet}</span>
									</li>
								))}
							</ul>
						</div>
					</div>
				</div>

				{/* Bottom Strip Invitation */}
				<div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-white/12 pt-6">
					<span className="font-mono text-[11px] text-white/45">
						{scenario.retrievedSummary} · {t.liveExecution.bottomIsolationNote}
					</span>
					<Link
						href="/sign-up"
						className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#8BB0FF] hover:text-white transition-colors"
					>
						<span>{t.liveExecution.runWorkspaceCta}</span>
						<ArrowUpRight className="h-3.5 w-3.5 rtl:scale-x-[-1]" />
					</Link>
				</div>
			</div>
		</section>
	);
}
