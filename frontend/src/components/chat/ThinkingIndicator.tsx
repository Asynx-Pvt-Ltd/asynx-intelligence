'use client';

import { useEffect, useState } from 'react';
import { cn } from '@/src/lib/utils';

interface ThinkingIndicatorProps {
	className?: string;
}

const SLOW_START_THRESHOLD_MS = 5000;

/**
 * Displays a calm three-dot indicator with progressive status copy while
 * awaiting the first reasoning or answer token from the model provider.
 */
export default function ThinkingIndicator({
	className,
}: ThinkingIndicatorProps) {
	const [isSlowStart, setIsSlowStart] = useState(false);

	useEffect(() => {
		const timer = setTimeout(() => {
			setIsSlowStart(true);
		}, SLOW_START_THRESHOLD_MS);

		return () => {
			clearTimeout(timer);
		};
	}, []);

	const statusLabel = isSlowStart ? 'Waiting on model…' : 'Thinking…';

	return (
		<div
			role="status"
			aria-live="polite"
			aria-label={statusLabel}
			className={cn('inline-flex items-center gap-2.5 py-0.5', className)}
		>
			<span className="flex items-center gap-1" aria-hidden="true">
				{[0, 1, 2].map((i) => (
					<span
						key={i}
						className="typing-dot h-1.5 w-1.5 rounded-full bg-muted-foreground/45 motion-reduce:animate-none"
						style={{ animationDelay: `${i * 0.18}s` }}
					/>
				))}
			</span>
			<span className="text-[12.5px] text-muted-foreground">{statusLabel}</span>
		</div>
	);
}
