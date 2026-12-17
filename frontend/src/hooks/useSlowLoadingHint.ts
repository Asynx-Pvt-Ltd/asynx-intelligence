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
	const [isSlow, setIsSlow] = useState(false);

	useEffect(() => {
		if (!isLoading) {
			setIsSlow(false);
			return;
		}

		const timer = window.setTimeout(() => {
			setIsSlow(true);
		}, thresholdMs);

		return () => {
			window.clearTimeout(timer);
		};
	}, [isLoading, thresholdMs]);

	return isSlow;
}
