'use client';

import Lenis from 'lenis';
import { useCallback, useEffect, useRef } from 'react';

/**
 * Initializes Lenis smooth scrolling on non-reduced-motion viewports and
 * returns a helper for smooth anchor navigation across landing chapters.
 */
export function useLenisScroll() {
	const lenisRef = useRef<Lenis | null>(null);

	useEffect(() => {
		if (typeof window === 'undefined') return;
		const prefersReducedMotion = window.matchMedia(
			'(prefers-reduced-motion: reduce)',
		).matches;
		if (prefersReducedMotion) return;

		const lenis = new Lenis({
			lerp: 0.085,
			smoothWheel: true,
			wheelMultiplier: 0.95,
		});
		lenisRef.current = lenis;

		let rafId = 0;
		const raf = (time: number) => {
			lenis.raf(time);
			rafId = window.requestAnimationFrame(raf);
		};
		rafId = window.requestAnimationFrame(raf);

		return () => {
			window.cancelAnimationFrame(rafId);
			lenis.destroy();
			lenisRef.current = null;
		};
	}, []);

	const scrollToSection = useCallback((target: string) => {
		const el =
			target === '#top'
				? document.documentElement
				: document.querySelector<HTMLElement>(target);

		if (lenisRef.current) {
			lenisRef.current.scrollTo(target === '#top' ? 0 : target, {
				offset: -56,
				duration: 1.15,
			});
			return;
		}

		if (el) {
			const prefersReduced = window.matchMedia(
				'(prefers-reduced-motion: reduce)',
			).matches;
			el.scrollIntoView({
				behavior: prefersReduced ? 'auto' : 'smooth',
				block: 'start',
			});
		}
	}, []);

	return { scrollToSection };
}
