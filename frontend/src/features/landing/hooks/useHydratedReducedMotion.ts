'use client';

import { useSyncExternalStore } from 'react';

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

function subscribe(callback: () => void): () => void {
	if (typeof window === 'undefined') return () => {};
	const media = window.matchMedia(REDUCED_MOTION_QUERY);
	media.addEventListener('change', callback);
	return () => media.removeEventListener('change', callback);
}

function getSnapshot(): boolean {
	if (typeof window === 'undefined') return false;
	return window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

function getServerSnapshot(): boolean {
	return false;
}

/**
 * Hydration-safe reduced-motion check using `useSyncExternalStore`.
 * Returns `false` during SSR/hydration, then stays synced with OS preference.
 */
export function useHydratedReducedMotion(): boolean {
	return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
