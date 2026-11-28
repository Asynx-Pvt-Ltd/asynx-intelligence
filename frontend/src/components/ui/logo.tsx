'use client';

import { cn } from '@/src/lib/utils';
import { useRouter } from 'next/navigation';

interface LogoProps {
	className?: string;
	enableRedirect?: boolean;
}

/**
 * Bespoke geometric prism mark for Asynx Intelligence.
 */
export default function Logo({ className, enableRedirect = false }: LogoProps) {
	const router = useRouter();

	return (
		<div
			className={cn('flex items-center justify-center', className)}
			onClick={() => {
				if (enableRedirect) router.push('/');
			}}
			role={enableRedirect ? 'button' : undefined}
			tabIndex={enableRedirect ? 0 : undefined}
			onKeyDown={(e) => {
				if (enableRedirect && (e.key === 'Enter' || e.key === ' ')) {
					e.preventDefault();
					router.push('/');
				}
			}}
			aria-label={enableRedirect ? 'Asynx Intelligence Home' : undefined}
			style={enableRedirect ? { cursor: 'pointer' } : undefined}
		>
			<svg
				viewBox="0 0 24 24"
				fill="none"
				xmlns="http://www.w3.org/2000/svg"
				className="w-full h-full"
				aria-label="Asynx Intelligence"
			>
				<path
					d="M12 3.25L20.75 12L12 20.75L3.25 12L12 3.25Z"
					stroke="currentColor"
					strokeWidth="1.9"
					strokeLinejoin="round"
				/>
				<path
					d="M12 7.75L16.25 12L12 16.25L7.75 12L12 7.75Z"
					fill="currentColor"
				/>
			</svg>
		</div>
	);
}
