'use client';

import { useAuth } from '@clerk/nextjs';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Check, MapPin, X } from 'lucide-react';
import { useCallback, useEffect, useId, useState } from 'react';
import {
	type TutorialSide,
	WORKSPACE_TUTORIAL_STEPS,
} from '@/src/constants/tutorial.constants';
import { useHydratedReducedMotion } from '@/src/features/landing/hooks/useHydratedReducedMotion';
import { cn } from '@/src/lib/utils';
import { useWorkspaceTutorialStore } from '@/src/stores/tutorial/workspaceTutorialStore';

interface TargetBox {
	top: number;
	left: number;
	width: number;
	height: number;
	vw: number;
	vh: number;
}

const PAD = 6;
const GAP = 14;
const CARD_MAX_WIDTH = 340;
const EST_CARD_HEIGHT = 220;

function findVisibleTarget(selector: string): HTMLElement | null {
	if (typeof document === 'undefined') return null;
	const matches = document.querySelectorAll<HTMLElement>(selector);
	for (const el of matches) {
		const rect = el.getBoundingClientRect();
		if (rect.width > 0 && rect.height > 0) {
			return el;
		}
	}
	return null;
}

function clamp(val: number, min: number, max: number): number {
	return Math.min(Math.max(val, min), Math.max(min, max));
}

function computeCardPosition(
	box: TargetBox | null,
	preferredSide: TutorialSide,
): { top: number; left: number; width: number } {
	const vw = box?.vw ?? (typeof window !== 'undefined' ? window.innerWidth : 1024);
	const vh = box?.vh ?? (typeof window !== 'undefined' ? window.innerHeight : 768);
	const width = Math.min(CARD_MAX_WIDTH, vw - 32);

	if (!box) {
		return {
			top: Math.max(24, Math.round((vh - EST_CARD_HEIGHT) / 2)),
			left: Math.max(16, Math.round((vw - width) / 2)),
			width,
		};
	}

	const spotTop = box.top - PAD;
	const spotLeft = box.left - PAD;
	const spotRight = box.left + box.width + PAD;
	const spotBottom = box.top + box.height + PAD;

	const tryRight = () => {
		const left = spotRight + GAP;
		if (left + width > vw - 16) return null;
		const top = clamp(spotTop, 16, vh - EST_CARD_HEIGHT - 16);
		return { top, left, width };
	};

	const tryLeft = () => {
		const left = spotLeft - GAP - width;
		if (left < 16) return null;
		const top = clamp(spotTop, 16, vh - EST_CARD_HEIGHT - 16);
		return { top, left, width };
	};

	const tryBottom = () => {
		const top = spotBottom + GAP;
		if (top + EST_CARD_HEIGHT > vh - 16) return null;
		const centeredLeft = box.left + box.width / 2 - width / 2;
		return { top, left: clamp(centeredLeft, 16, vw - width - 16), width };
	};

	const tryTop = () => {
		const top = spotTop - GAP - EST_CARD_HEIGHT;
		if (top < 16) return null;
		const centeredLeft = box.left + box.width / 2 - width / 2;
		return { top, left: clamp(centeredLeft, 16, vw - width - 16), width };
	};

	const orderBySide: Record<TutorialSide, Array<() => { top: number; left: number; width: number } | null>> = {
		right: [tryRight, tryBottom, tryTop, tryLeft],
		left: [tryLeft, tryBottom, tryTop, tryRight],
		bottom: [tryBottom, tryTop, tryRight, tryLeft],
		top: [tryTop, tryBottom, tryRight, tryLeft],
	};

	for (const fn of orderBySide[preferredSide]) {
		const candidate = fn();
		if (candidate) return candidate;
	}

	return {
		top: clamp(vh / 2 - EST_CARD_HEIGHT / 2, 16, vh - EST_CARD_HEIGHT - 16),
		left: clamp(vw / 2 - width / 2, 16, vw - width - 16),
		width,
	};
}

export function WorkspaceTutorialGuide() {
	const maskId = useId();
	const { userId } = useAuth();
	const shouldReduceMotion = useHydratedReducedMotion();

	const isOpen = useWorkspaceTutorialStore((s) => s.isOpen);
	const stepIndex = useWorkspaceTutorialStore((s) => s.stepIndex);
	const nextStep = useWorkspaceTutorialStore((s) => s.nextStep);
	const prevStep = useWorkspaceTutorialStore((s) => s.prevStep);
	const closeTutorial = useWorkspaceTutorialStore((s) => s.closeTutorial);

	const steps = WORKSPACE_TUTORIAL_STEPS;
	const currentStep = steps[stepIndex] ?? steps[0];
	const totalSteps = steps.length;
	const isLastStep = stepIndex >= totalSteps - 1;

	const [targetBox, setTargetBox] = useState<TargetBox | null>(null);

	const measureTarget = useCallback(() => {
		if (!isOpen || !currentStep) return;
		const el = findVisibleTarget(currentStep.selector);
		if (!el) {
			setTargetBox(null);
			return;
		}
		const rect = el.getBoundingClientRect();
		setTargetBox({
			top: rect.top,
			left: rect.left,
			width: rect.width,
			height: rect.height,
			vw: window.innerWidth,
			vh: window.innerHeight,
		});
	}, [isOpen, currentStep]);

	useEffect(() => {
		if (!isOpen) return;

		const el = currentStep ? findVisibleTarget(currentStep.selector) : null;
		el?.scrollIntoView({ block: 'nearest', inline: 'nearest' });

		let rafId = window.requestAnimationFrame(measureTarget);
		const scheduleMeasure = () => {
			window.cancelAnimationFrame(rafId);
			rafId = window.requestAnimationFrame(measureTarget);
		};

		window.addEventListener('resize', scheduleMeasure);
		window.addEventListener('scroll', scheduleMeasure, true);
		return () => {
			window.cancelAnimationFrame(rafId);
			window.removeEventListener('resize', scheduleMeasure);
			window.removeEventListener('scroll', scheduleMeasure, true);
		};
	}, [isOpen, currentStep, measureTarget]);

	useEffect(() => {
		if (!isOpen) return;
		const handleKeyDown = (event: KeyboardEvent) => {
			if (event.key === 'Escape') {
				event.preventDefault();
				closeTutorial(userId);
			} else if (event.key === 'ArrowRight') {
				event.preventDefault();
				nextStep(totalSteps, userId);
			} else if (event.key === 'ArrowLeft') {
				event.preventDefault();
				prevStep();
			}
		};
		window.addEventListener('keydown', handleKeyDown);
		return () => window.removeEventListener('keydown', handleKeyDown);
	}, [isOpen, totalSteps, userId, nextStep, prevStep, closeTutorial]);

	if (!isOpen || !currentStep) return null;

	const cardPos = computeCardPosition(targetBox, currentStep.preferredSide);

	return (
		<div
			className="fixed inset-0 z-[80]"
			role="dialog"
			aria-modal="true"
			aria-label={`Workspace guide: ${currentStep.title}`}
		>
			{/* Spotlight Dimmer Overlay */}
			<svg
				className="pointer-events-auto fixed inset-0 h-full w-full"
				aria-hidden="true"
			>
				<defs>
					<mask id={maskId}>
						<rect width="100%" height="100%" fill="white" />
						{targetBox && (
							<rect
								x={Math.max(0, targetBox.left - PAD)}
								y={Math.max(0, targetBox.top - PAD)}
								width={targetBox.width + PAD * 2}
								height={targetBox.height + PAD * 2}
								rx={10}
								fill="black"
							/>
						)}
					</mask>
				</defs>
				<rect
					width="100%"
					height="100%"
					fill="rgba(12, 14, 18, 0.56)"
					mask={`url(#${maskId})`}
				/>
			</svg>

			{/* Highlight Ring Around Active UI Target */}
			{targetBox && (
				<div
					aria-hidden="true"
					className="pointer-events-none fixed rounded-[10px] border-2 border-primary shadow-[0_0_0_4px_rgba(37,99,235,0.18)] transition-all duration-200 ease-out"
					style={{
						top: targetBox.top - PAD,
						left: targetBox.left - PAD,
						width: targetBox.width + PAD * 2,
						height: targetBox.height + PAD * 2,
					}}
				/>
			)}

			{/* Concise Guide Popover */}
			<AnimatePresence mode="wait">
				<motion.div
					key={currentStep.id}
					initial={shouldReduceMotion ? false : { opacity: 0, y: 6, scale: 0.985 }}
					animate={{ opacity: 1, y: 0, scale: 1 }}
					exit={shouldReduceMotion ? undefined : { opacity: 0, y: -4, scale: 0.985 }}
					transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
					style={{
						top: cardPos.top,
						left: cardPos.left,
						width: cardPos.width,
					}}
					className="fixed z-10 rounded-xl border border-border bg-card p-4 text-card-foreground shadow-2xl"
				>
					<div className="flex items-center justify-between gap-2">
						<span className="inline-flex items-center gap-1.5 rounded-md bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">
							<MapPin className="h-3 w-3" />
							<span>{currentStep.whereHint}</span>
						</span>

						<div className="flex items-center gap-2">
							<span className="font-mono text-[11px] text-muted-foreground">
								{stepIndex + 1} / {totalSteps}
							</span>
							<button
								type="button"
								onClick={() => closeTutorial(userId)}
								aria-label="Skip tutorial"
								title="Skip tutorial"
								className="flex h-6 w-6 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground transition-colors cursor-pointer"
							>
								<X className="h-3.5 w-3.5" />
							</button>
						</div>
					</div>

					<h2 className="mt-3 text-[15px] font-semibold tracking-tight text-foreground">
						{currentStep.title}
					</h2>
					<p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">
						{currentStep.description}
					</p>

					{/* Step progress bar */}
					<div className="mt-4 flex gap-1" aria-hidden="true">
						{steps.map((step, idx) => (
							<span
								key={step.id}
								className={cn(
									'h-1 flex-1 rounded-full transition-colors duration-200',
									idx <= stepIndex ? 'bg-primary' : 'bg-muted',
								)}
							/>
						))}
					</div>

					<div className="mt-4 flex items-center justify-between gap-2">
						<button
							type="button"
							onClick={() => closeTutorial(userId)}
							className="text-[12.5px] font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
						>
							Skip
						</button>

						<div className="flex items-center gap-2">
							{stepIndex > 0 && (
								<button
									type="button"
									onClick={prevStep}
									className="inline-flex h-8 items-center gap-1 rounded-lg border border-border bg-background px-2.5 text-[12.5px] font-medium text-foreground hover:bg-muted transition-colors cursor-pointer"
								>
									<ArrowLeft className="h-3.5 w-3.5" />
									<span>Back</span>
								</button>
							)}
							<button
								type="button"
								onClick={() => nextStep(totalSteps, userId)}
								className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-primary px-3 text-[12.5px] font-medium text-primary-foreground hover:opacity-90 transition-opacity cursor-pointer"
							>
								<span>{isLastStep ? 'Done' : 'Next'}</span>
								{isLastStep ? (
									<Check className="h-3.5 w-3.5" />
								) : (
									<ArrowRight className="h-3.5 w-3.5" />
								)}
							</button>
						</div>
					</div>
				</motion.div>
			</AnimatePresence>
		</div>
	);
}
