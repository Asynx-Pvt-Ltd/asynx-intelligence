'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Copies text to the system clipboard and tracks transient copied state
 * with automatic timer cleanup across consecutive clicks and unmounts.
 */
export function useCopyToClipboard(resetMs = 1800) {
	const [copied, setCopied] = useState(false);
	const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

	useEffect(() => {
		return () => {
			if (timerRef.current !== null) {
				clearTimeout(timerRef.current);
			}
		};
	}, []);

	const copy = useCallback(
		async (text: string): Promise<boolean> => {
			if (timerRef.current !== null) {
				clearTimeout(timerRef.current);
				timerRef.current = null;
			}

			try {
				await navigator.clipboard.writeText(text);
				setCopied(true);
				timerRef.current = setTimeout(() => {
					setCopied(false);
					timerRef.current = null;
				}, resetMs);
				return true;
			} catch {
				return false;
			}
		},
		[resetMs],
	);

	return { copied, copy };
}
