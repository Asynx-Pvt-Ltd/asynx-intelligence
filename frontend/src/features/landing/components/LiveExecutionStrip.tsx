'use client';

import { motion } from 'framer-motion';
import { ArrowUpRight, Play } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import {
	DEPLOYMENT_POSTURES,
	EXECUTION_SCENARIOS,
	type DeploymentPostureId,
	type ParserModeId,
} from '@/src/features/landing/data/landingContent';
import { useHydratedReducedMotion } from '@/src/features/landing/hooks/useHydratedReducedMotion';
import { cn } from '@/src/lib/utils';

export default function LiveExecutionStrip() {
	const [postureId, setPostureId] = useState<DeploymentPostureId>('byok');
	const [parserMode, setParserMode] = useState<ParserModeId>('quality');
	const [scenarioId, setScenarioId] = useState<string>(EXECUTION_SCENARIOS[0].id);
	const [runKey, setRunKey] = useState(0);
	const [traceStep, setTraceStep] = useState(3);
	const hasMountedRef = useRef(false);
	const shouldReduceMotion = useHydratedReducedMotion();

	const posture =
		DEPLOYMENT_POSTURES.find((p) => p.id === postureId) ??
		DEPLOYMENT_POSTURES[0];
	const scenario =
		EXECUTION_SCENARIOS.find((s) => s.id === scenarioId) ??
		EXECUTION_SCENARIOS[0];

	useEffect(() => {
		if (!hasMountedRef.current) {
			hasMountedRef.current = true;
			return;
		}
		if (shouldReduceMotion) {
			setTraceStep(3);
			return;
		}
		setTraceStep(1);
		const t1 = window.setTimeout(() => setTraceStep(2), 380);
		const t2 = window.setTimeout(() => setTraceStep(3), 820);
		return () => {
			window.clearTimeout(t1);
			window.clearTimeout(t2);
		};
	}, [postureId, parserMode, scenarioId, runKey, shouldReduceMotion]);

	return (
		<section
			id="live-trace"
			className="scroll-mt-14 border-b border-white/10 bg-[#0B0E14] text-[#F2F4F7]"
		>
			<div className="mx-auto max-w-[1400px] px-5 py-20 sm:px-8 lg:px-12 lg:py-28">
				{/* Top Editorial Row */}
				<div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between border-b border-white/12 pb-10">
					<div className="max-w-2xl">
						<p className="font-mono text-[11px] tracking-[0.2em] uppercase text-[#6E9BFF]">
							02 / LIVE EXECUTION INSTRUMENT
						</p>
						<h2 className="mt-3 font-serif text-3xl sm:text-4xl lg:text-[2.75rem] font-normal leading-[1.12] tracking-[-0.02em] text-white">
							Inspect the path from prompt to grounded proof.
						</h2>
					</div>
					<p className="max-w-md text-[14px] leading-relaxed text-[#9CA3B2]">
						Switch deployment postures, choose a document parsing mode, and
						trace how Keystone enforces tenant and key custody boundaries before a
						single token streams.
					</p>
				</div>

				{/* Hairline Posture Tabs + Parser Mode Switch */}
				<div className="flex flex-col gap-5 border-b border-white/12 py-5 lg:flex-row lg:items-center lg:justify-between">
					<div
						className="flex flex-wrap items-center gap-6 sm:gap-8"
						role="tablist"
						aria-label="Deployment posture selector"
					>
						{DEPLOYMENT_POSTURES.map((item) => {
							const active = item.id === postureId;
							return (
								<button
									key={item.id}
									type="button"
									role="tab"
									aria-selected={active}
									onClick={() => setPostureId(item.id)}
									className={cn(
										'relative pb-2 text-left transition-colors cursor-pointer',
										active
											? 'text-white'
											: 'text-white/50 hover:text-white/80',
									)}
								>
									<span className="block text-[13px] font-medium tracking-wide">
										{item.label}
									</span>
									<span className="hidden sm:block font-mono text-[10.5px] text-white/45 mt-0.5">
										{item.subtitle}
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
							<span className="text-white/45 uppercase tracking-wider">
								PDF Parser:
							</span>
							{(['quality', 'speed'] as const).map((mode) => (
								<button
									key={mode}
									type="button"
									onClick={() => setParserMode(mode)}
									aria-pressed={parserMode === mode}
									className={cn(
										'px-2.5 py-1 border transition-colors uppercase cursor-pointer rounded-[2px]',
										parserMode === mode
											? 'border-[#4F83FF] text-[#8BB0FF] bg-[#4F83FF]/10'
											: 'border-white/15 text-white/55 hover:text-white',
									)}
								>
									{mode}
								</button>
							))}
						</div>

						<button
							type="button"
							onClick={() => setRunKey((k) => k + 1)}
							className="inline-flex items-center gap-1.5 border border-white/20 px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider text-white/85 hover:border-[#4F83FF] hover:text-white transition-colors cursor-pointer rounded-[2px]"
						>
							<Play className="h-3 w-3 text-[#4F83FF]" />
							Replay Trace
						</button>
					</div>
				</div>

				{/* Workload Starter Ledger */}
				<div className="grid grid-cols-1 border-b border-white/12 md:grid-cols-3 md:divide-x md:divide-white/12">
					{EXECUTION_SCENARIOS.map((item, idx) => {
						const active = item.id === scenarioId;
						return (
							<button
								key={item.id}
								type="button"
								onClick={() => setScenarioId(item.id)}
								className={cn(
									'group flex flex-col justify-between gap-2 px-0 py-5 text-left transition-colors cursor-pointer md:px-6 first:md:pl-0 last:md:pr-0',
									idx > 0 && 'border-t border-white/12 md:border-t-0',
									active ? 'text-white' : 'text-white/55 hover:text-white/85',
								)}
							>
								<div className="flex items-center justify-between gap-2">
									<span className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-[#6E9BFF]">
										0{idx + 1} · {item.label}
									</span>
									<span
										className={cn(
											'h-1.5 w-1.5 rounded-full transition-colors',
											active ? 'bg-[#4F83FF]' : 'bg-white/20',
										)}
									/>
								</div>
								<p className="text-[13px] leading-relaxed line-clamp-2">
									&ldquo;{item.prompt}&rdquo;
								</p>
							</button>
						);
					})}
				</div>

				{/* 3-Column Live Architectural Readout (Hairline Divided) */}
				<div className="grid grid-cols-1 lg:grid-cols-12 lg:divide-x lg:divide-white/12 pt-8 gap-10 lg:gap-0">
					{/* Col 01 — Tenant & Key Boundary */}
					<div className="lg:col-span-3 lg:pr-8 space-y-5">
						<div className="flex items-center justify-between">
							<span className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-white/50">
								01 · Tenant &amp; Key Boundary
							</span>
							<span className="font-mono text-[10px] text-[#6E9BFF]">
								{traceStep >= 1 ? 'ACTIVE' : 'QUEUED'}
							</span>
						</div>

						<div className="space-y-3.5 font-mono text-[11.5px]">
							<div className="border-l-2 border-[#4F83FF] pl-3 space-y-1">
								<p className="text-white">Clerk Session Verified</p>
								<p className="text-white/55">BFF: requireTenantAuth()</p>
							</div>
							<div className="border-l-2 border-[#4F83FF]/70 pl-3 space-y-1">
								<p className="text-white">
									X-Tenant-Org-Id: org_asynx_eval
								</p>
								<p className="text-white/55">Signed via X-Internal-API-Key</p>
							</div>
							<div className="border-l-2 border-white/25 pl-3 space-y-1">
								<p className="text-[#8BB0FF]">{posture.credentialStep}</p>
								<p className="text-white/60">{posture.gatewayLabel}</p>
								<p className="text-white/45">{posture.endpointNote}</p>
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
							<span className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-white/50">
								02 · PGVector Org Retrieval
							</span>
							<span className="font-mono text-[10px] text-[#6E9BFF]">
								{traceStep >= 2 ? 'SCOPED' : 'INDEXING'}
							</span>
						</div>

						<div className="space-y-3 font-mono text-[11.5px]">
							<p className="text-white/85">
								Source: <span className="text-white">{scenario.documentName}</span>
							</p>
							<p className="text-white/60">
								Parser Strategy:{' '}
								<span className="text-[#8BB0FF] uppercase">{parserMode}</span>
								{parserMode === 'quality'
									? ' (Tables & Multi-Column Fidelity)'
									: ' (Rapid Chunk Ingestion)'}
							</p>
							<p className="text-white/60 border-b border-white/10 pb-3">
								Namespace: org_asynx_eval_conv_01
							</p>
						</div>

						<div className="space-y-4">
							{scenario.chunks.map((chunk) => (
								<div key={chunk.ref} className="space-y-1">
									<p className="font-mono text-[10.5px] text-[#6E9BFF]">
										{chunk.ref}
									</p>
									<p className="text-[12.5px] leading-relaxed text-white/75">
										{chunk.excerpt}
									</p>
								</div>
							))}
						</div>
					</div>

					{/* Col 03 — Transparent Reasoning & Output */}
					<div
						className={cn(
							'lg:col-span-5 lg:pl-8 space-y-5 transition-opacity duration-300',
							traceStep >= 3 ? 'opacity-100' : 'opacity-35',
						)}
					>
						<div className="flex items-center justify-between">
							<span className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-white/50">
								03 · Reasoning &amp; Streamed Answer
							</span>
							<span className="font-mono text-[10px] text-[#6E9BFF]">
								{traceStep >= 3 ? 'SSE STREAM COMPLETE' : 'DELIBERATING'}
							</span>
						</div>

						{/* Native Reasoning Inset */}
						<div className="border-l border-[#4F83FF]/50 pl-4 space-y-1.5">
							<p className="font-mono text-[10px] uppercase tracking-widest text-[#8BB0FF]">
								Reasoning Trace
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
							<p className="font-serif text-[19px] text-white">
								{scenario.outputHeadline}
							</p>
							{scenario.outputParagraphs.map((paragraph) => (
								<p
									key={paragraph}
									className="text-[13.5px] leading-[1.65] text-white/80"
								>
									{paragraph}
								</p>
							))}
						</div>
					</div>
				</div>

				{/* Bottom Strip Invitation */}
				<div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-white/12 pt-6">
					<span className="font-mono text-[11px] text-white/45">
						{scenario.retrievedSummary} · Zero cross-tenant vector pooling
					</span>
					<Link
						href="/sign-up"
						className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#8BB0FF] hover:text-white transition-colors"
					>
						Run this workflow in your own workspace
						<ArrowUpRight className="h-3.5 w-3.5" />
					</Link>
				</div>
			</div>
		</section>
	);
}
