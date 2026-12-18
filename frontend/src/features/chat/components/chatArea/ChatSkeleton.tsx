'use client';

import { useSlowLoadingHint } from '@/src/hooks/useSlowLoadingHint';

export const ChatSkeleton = () => {
	const isColdStarting = useSlowLoadingHint(true, 2000);

	return (
		<div
			className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-4 sm:px-6 py-8"
			aria-busy="true"
			aria-label="Loading conversation"
		>
			{isColdStarting && (
				<p className="text-center text-[12px] text-muted-foreground/75 animate-pulse">
					Waking AI workspace…
				</p>
			)}
			{[65, 82, 48, 76].map((w, i) => (
				<div
					key={i}
					className="h-11 rounded-2xl shimmer"
					style={{
						width: `${w}%`,
						alignSelf: i % 2 === 0 ? 'flex-end' : 'flex-start',
					}}
				/>
			))}
		</div>
	);
};
