'use client';

import { useEffect, useState } from 'react';

/**
 * Returns true once `isLoading` remains active past `thresholdMs` (e.g. during
 * Cloud Run scale-to-zero cold starts), staying false for fast cached responses.
 */
export function useSlowLoadingHint(
	isLoading: boolean,
	thresholdMs = 2000,
): boolean {
	const [timedOut, setTimedOut] = useState(false);
	const [prevLoading, setPrevLoading] = useState(isLoading);

	if (prevLoading !== isLoading) {
		setPrevLoading(isLoading);
		if (!isLoading) {
			setTimedOut(false);
		}
	}

	useEffect(() => {
		if (!isLoading) return;

		const timer = window.setTimeout(() => {
			setTimedOut(true);
		}, thresholdMs);

		return () => {
			window.clearTimeout(timer);
		};
	}, [isLoading, thresholdMs]);

	return isLoading && timedOut;
}
