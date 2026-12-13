'use client';

import { cn } from '@/src/lib/utils';
import { useRouter } from 'next/navigation';

interface LogoProps {
	className?: string;
	enableRedirect?: boolean;
	redirectHref?: string;
}

/**
 * Architectural Keystone & Vector-Cut mark for Keystone by Asynx.
 */
export default function Logo({
	className,
	enableRedirect = false,
	redirectHref = '/workspace',
}: LogoProps) {
	const router = useRouter();

	return (
		<div
			className={cn('flex items-center justify-center', className)}
			onClick={() => {
				if (enableRedirect) router.push(redirectHref);
			}}
			role={enableRedirect ? 'button' : undefined}
			tabIndex={enableRedirect ? 0 : undefined}
			onKeyDown={(e) => {
				if (enableRedirect && (e.key === 'Enter' || e.key === ' ')) {
					e.preventDefault();
					router.push(redirectHref);
				}
			}}
			aria-label={enableRedirect ? 'Keystone by Asynx Home' : undefined}
			style={enableRedirect ? { cursor: 'pointer' } : undefined}
		>
			<svg
				viewBox="0 0 24 24"
				fill="none"
				xmlns="http://www.w3.org/2000/svg"
				className="w-full h-full"
				aria-hidden={enableRedirect || undefined}
				aria-label={enableRedirect ? undefined : 'Keystone by Asynx'}
			>
				<path
					d="M4.25 4.25H19.75L16.85 19.75H7.15L4.25 4.25Z"
					stroke="currentColor"
					strokeWidth="1.85"
					strokeLinejoin="round"
				/>
				<path
					fillRule="evenodd"
					clipRule="evenodd"
					d="M8.35 8.25H15.65L14.1 16H9.9L8.35 8.25ZM12 10.15L10.65 12.15L12 14.15L13.35 12.15L12 10.15Z"
					fill="currentColor"
				/>
			</svg>
		</div>
	);
}
