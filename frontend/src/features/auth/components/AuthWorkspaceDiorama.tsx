'use client';

import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
	Check,
	FileText,
	Lock,
	Server,
	ShieldCheck,
	Sparkles,
} from 'lucide-react';
import type { Dictionary } from '@/src/i18n/dictionaries/types';
import { cn } from '@/src/lib/utils';

interface AuthWorkspaceDioramaProps {
	t: Dictionary;
	activeId: string;
	activeTag: string;
	activeCaption: string;
	shouldReduceMotion: boolean;
}

const TRANSITION_EASE = [0.22, 1, 0.36, 1] as const;

export function AuthWorkspaceDiorama({
	t,
	activeId,
	activeTag,
	activeCaption,
	shouldReduceMotion,
}: AuthWorkspaceDioramaProps) {
	const [scenarioIdx, setScenarioIdx] = useState(0);
	const [chunkIdx, setChunkIdx] = useState(0);
	const [postureIdx, setPostureIdx] = useState(1);

	const scenarios = t.liveExecution.scenarios;
	const activeScenario = scenarios[scenarioIdx] ?? scenarios[0];
	const activeChunk =
		activeScenario?.chunks[chunkIdx] ?? activeScenario?.chunks[0];

	const postures = t.liveExecution.postures;
	const activePosture = postures[postureIdx] ?? postures[0];
	const archChapters = t.architecture.chapters.slice(0, 3);

	return (
		<div className="relative overflow-hidden rounded-xl border border-border bg-card shadow-[var(--shadow-xl)]">
			{/* Subtle architectural grid backdrop */}
			<div
				aria-hidden="true"
				className="pointer-events-none absolute inset-0 opacity-[0.32] dark:opacity-[0.22]"
				style={{
					backgroundImage:
						'radial-gradient(circle at 1px 1px, currentColor 0.75px, transparent 0)',
					backgroundSize: '20px 20px',
					color: 'var(--border)',
				}}
			/>

			{/* Window Chrome */}
			<div
				dir="ltr"
				className="relative z-10 flex items-center justify-between border-b border-border bg-muted/45 px-4 py-2.5 backdrop-blur-sm"
			>
				<div className="flex items-center gap-1.5">
					<span className="h-2.5 w-2.5 rounded-full bg-foreground/15" />
					<span className="h-2.5 w-2.5 rounded-full bg-foreground/15" />
					<span className="h-2.5 w-2.5 rounded-full bg-foreground/15" />
				</div>
				<div className="inline-flex items-center gap-1.5 rounded-md border border-border bg-background/85 px-2.5 py-0.5 font-mono text-[10.5px] text-muted-foreground">
					<Lock className="h-2.5 w-2.5 text-primary" />
					<span>keystone.asynx.in/workspace</span>
				</div>
				<span className="font-mono text-[10px] tracking-wider uppercase text-primary">
					{activeTag}
				</span>
			</div>

			{/* Interactive Coded Workspace Surface */}
			<div className="relative z-10 min-h-[372px] p-5 sm:p-6">
				<AnimatePresence mode="wait" initial={false}>
					{activeId === 'chat' && activeScenario && (
						<motion.div
							key="diorama-chat"
							initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
							animate={{ opacity: 1, y: 0 }}
							exit={shouldReduceMotion ? undefined : { opacity: 0, y: -6 }}
							transition={{ duration: 0.24, ease: TRANSITION_EASE }}
							className="space-y-4 text-start"
						>
							{/* Interactive document scenario selector */}
							<div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/80 pb-3">
								<div className="flex flex-wrap items-center gap-1.5">
									{scenarios.slice(0, 2).map((scenario, idx) => (
										<button
											key={scenario.id}
											type="button"
											onClick={() => {
												setScenarioIdx(idx);
												setChunkIdx(0);
											}}
											className={cn(
												'rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors',
												scenarioIdx === idx
													? 'bg-primary/12 text-primary ring-1 ring-primary/25'
													: 'text-muted-foreground hover:bg-muted hover:text-foreground',
											)}
										>
											{scenario.label}
										</button>
									))}
								</div>
								<span
									dir="ltr"
									className="inline-flex items-center gap-1.5 font-mono text-[10.5px] text-muted-foreground"
								>
									<FileText className="h-3 w-3 text-primary" />
									{activeScenario.documentName}
								</span>
							</div>

							{/* Prompt line */}
							<div className="ms-auto max-w-[90%] rounded-lg border border-border bg-muted/45 px-3.5 py-2.5 text-[12.5px] leading-relaxed text-foreground">
								{activeScenario.prompt}
							</div>

							{/* Grounded Answer + Interactive Source Citations */}
							<div className="space-y-3 border-s-2 border-primary/50 ps-4">
								<div className="flex items-center justify-between gap-2">
									<span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-primary">
										<Sparkles className="h-3 w-3" />
										{activeScenario.outputHeadline}
									</span>
									<span className="font-mono text-[10px] text-muted-foreground">
										{t.liveExecution.parserModes.quality}
									</span>
								</div>

								<ul className="space-y-1.5 text-[12.5px] leading-relaxed text-foreground/90">
									{activeScenario.outputBullets.map((bullet, bIdx) => (
										<li key={bIdx} className="flex items-start gap-2">
											<span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-primary" />
											<span>{bullet}</span>
										</li>
									))}
								</ul>

								{/* Clickable citation drawer */}
								<div className="pt-1">
									<div className="flex flex-wrap gap-1.5">
										{activeScenario.chunks.map((chunk, cIdx) => (
											<button
												key={chunk.ref}
												type="button"
												onClick={() => setChunkIdx(cIdx)}
												className={cn(
													'rounded px-2 py-0.5 font-mono text-[10.5px] transition-colors',
													chunkIdx === cIdx
														? 'bg-primary text-primary-foreground'
														: 'border border-border bg-background/80 text-muted-foreground hover:text-foreground',
												)}
											>
												[{cIdx + 1}] {chunk.ref}
											</button>
										))}
									</div>
									{activeChunk && (
										<p className="mt-2 rounded-md border border-border/80 bg-background/75 px-3 py-2 text-[11.5px] leading-relaxed text-muted-foreground">
											“{activeChunk.excerpt}”
										</p>
									)}
								</div>
							</div>
						</motion.div>
					)}

					{activeId === 'models' && (
						<motion.div
							key="diorama-models"
							initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
							animate={{ opacity: 1, y: 0 }}
							exit={shouldReduceMotion ? undefined : { opacity: 0, y: -6 }}
							transition={{ duration: 0.24, ease: TRANSITION_EASE }}
							className="space-y-4 text-start"
						>
							<div className="flex items-center justify-between border-b border-border/80 pb-3">
								<span className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
									{t.liveExecution.tablistAria}
								</span>
								<span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] text-primary">
									<Server className="h-3 w-3" />
									{activePosture?.endpointNote}
								</span>
							</div>

							<div className="space-y-2">
								{postures.map((posture, idx) => {
									const isSelected = idx === postureIdx;
									return (
										<button
											key={posture.id}
											type="button"
											onClick={() => setPostureIdx(idx)}
											className={cn(
												'flex w-full items-start justify-between gap-3 rounded-lg border px-3.5 py-3 text-start transition-all',
												isSelected
													? 'border-primary/45 bg-primary/6 shadow-sm'
													: 'border-border/75 bg-background/60 hover:border-border hover:bg-muted/40',
											)}
										>
											<div className="space-y-0.5">
												<div className="flex items-center gap-2">
													<span className="text-[13px] font-medium text-foreground">
														{posture.label}
													</span>
												</div>
												<p className="text-[11.5px] text-muted-foreground">
													{posture.subtitle}
												</p>
											</div>
											<span
												className={cn(
													'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border',
													isSelected
														? 'border-primary bg-primary text-primary-foreground'
														: 'border-border bg-background text-transparent',
												)}
											>
												<Check className="h-3 w-3" />
											</span>
										</button>
									);
								})}
							</div>

							{activePosture && (
								<div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/80 bg-muted/35 px-3.5 py-2.5 text-[11.5px]">
									<span className="font-medium text-foreground">
										{activePosture.gatewayLabel}
									</span>
									<span className="font-mono text-[10.5px] text-primary">
										{activePosture.credentialStep}
									</span>
								</div>
							)}
						</motion.div>
					)}

					{activeId === 'settings' && (
						<motion.div
							key="diorama-settings"
							initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
							animate={{ opacity: 1, y: 0 }}
							exit={shouldReduceMotion ? undefined : { opacity: 0, y: -6 }}
							transition={{ duration: 0.24, ease: TRANSITION_EASE }}
							className="space-y-4 text-start"
						>
							<div className="flex items-center justify-between border-b border-border/80 pb-3">
								<span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-primary">
									<ShieldCheck className="h-3.5 w-3.5" />
									{t.liveExecution.signedVia}
								</span>
								<span className="font-mono text-[10.5px] text-muted-foreground">
									{t.liveExecution.clerkVerified}
								</span>
							</div>

							<div className="space-y-2.5">
								{archChapters.map((chapter) => (
									<div
										key={chapter.id}
										className="border-s-2 border-primary/40 bg-background/60 ps-3.5 pe-3 py-2"
									>
										<div className="flex items-center justify-between gap-2">
											<span className="text-[12.5px] font-medium text-foreground">
												{chapter.title}
											</span>
											<span className="font-mono text-[10px] uppercase tracking-wider text-primary">
												{chapter.invariant}
											</span>
										</div>
										<p className="mt-1 line-clamp-2 text-[11.5px] leading-relaxed text-muted-foreground">
											{chapter.summary}
										</p>
									</div>
								))}
							</div>

							<div className="flex items-center justify-between rounded-md border border-border/80 bg-muted/35 px-3 py-2 text-[11px] text-muted-foreground">
								<span>{t.liveExecution.bottomIsolationNote}</span>
								<span className="font-mono text-[10px] uppercase text-foreground">
									{t.liveExecution.statusScoped}
								</span>
							</div>
						</motion.div>
					)}
				</AnimatePresence>
			</div>

			{/* Sub-footer caption bar */}
			<div className="relative z-10 flex items-center justify-between border-t border-border/80 bg-muted/30 px-4 py-2 text-[11.5px] text-muted-foreground">
				<span>{activeCaption}</span>
				<span className="font-mono text-[10px] uppercase tracking-wider text-foreground/70">
					{t.auth.previewBadge}
				</span>
			</div>
		</div>
	);
}
