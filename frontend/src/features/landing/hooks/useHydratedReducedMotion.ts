'use client';

import { useEffect, useState } from 'react';

/**
 * Hydration-safe reduced-motion check. Always returns false on SSR and initial
 * hydration render, then reflects the user's OS setting after mount so
 * SSR/client trees never diverge.
 */
export function useHydratedReducedMotion(): boolean {
	const [prefersReduced, setPrefersReduced] = useState(false);

	useEffect(() => {
		if (typeof window === 'undefined') return;
		const media = window.matchMedia('(prefers-reduced-motion: reduce)');
		setPrefersReduced(media.matches);

		const onChange = (event: MediaQueryListEvent) => {
			setPrefersReduced(event.matches);
		};
		media.addEventListener('change', onChange);
		return () => media.removeEventListener('change', onChange);
	}, []);

	return prefersReduced;
}
