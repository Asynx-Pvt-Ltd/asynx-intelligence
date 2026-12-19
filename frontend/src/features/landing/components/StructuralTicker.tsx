'use client';

import {
	motion,
	useAnimationFrame,
	useMotionValue,
	useScroll,
	useSpring,
	useTransform,
	useVelocity,
} from 'framer-motion';
import { useRef, useState } from 'react';
import { TICKER_ITEMS } from '@/src/features/landing/data/landingContent';
import { useHydratedReducedMotion } from '@/src/features/landing/hooks/useHydratedReducedMotion';

export default function StructuralTicker() {
	const [paused, setPaused] = useState(false);
	const shouldReduceMotion = useHydratedReducedMotion();
	const baseX = useMotionValue(0);
	const { scrollY } = useScroll();
	const scrollVelocity = useVelocity(scrollY);
	const smoothVelocity = useSpring(scrollVelocity, {
		damping: 50,
		stiffness: 300,
	});
	const directionFactor = useRef(1);

	useAnimationFrame((_, delta) => {
		if (shouldReduceMotion || paused) return;
		const velocity = smoothVelocity.get();
		if (velocity < 0) directionFactor.current = -1;
		else if (velocity > 0) directionFactor.current = 1;

		const clampedDelta = Math.min(delta, 50) / 1000;
		const velocityBoost = Math.min(Math.abs(velocity) / 450, 3.2);
		let next =
			baseX.get() -
			(1.6 + velocityBoost * 1.4) * clampedDelta * directionFactor.current;

		if (next <= -50) next += 50;
		if (next >= 0) next -= 50;
		baseX.set(next);
	});

	const x = useTransform(baseX, (val) => `${val}%`);

	return (
		<section
			dir="ltr"
			aria-label="Supported models and architectural invariants"
			className="relative overflow-hidden border-y border-[#141413]/12 bg-[#EFECE5] py-3.5 dark:border-white/10 dark:bg-[#11151D]"
			onMouseEnter={() => setPaused(true)}
			onMouseLeave={() => setPaused(false)}
		>
			<motion.div
				style={shouldReduceMotion ? undefined : { x }}
				className="flex w-max items-center whitespace-nowrap"
			>
				{[0, 1].map((dup) => (
					<div key={dup} className="flex items-center">
						{TICKER_ITEMS.map((item) => (
							<div key={`${dup}-${item}`} className="flex items-center">
								<span className="px-6 font-mono text-[11px] font-medium tracking-[0.2em] uppercase text-[#141413]/75 dark:text-white/75">
									{item}
								</span>
								<span
									aria-hidden="true"
									className="text-[11px] text-[#1D4ED8] dark:text-[#4F83FF]"
								>
									·
								</span>
							</div>
						))}
					</div>
				))}
			</motion.div>
		</section>
	);
}
