import React from 'react';
import { cn } from '@/src/lib/utils';

const StarterChatWrapper = ({ children }: { children: React.ReactNode }) => {
	return (
		<div
			className={cn(
				'relative flex min-h-full flex-col items-center justify-center px-4 py-12',
				'bg-background',
			)}
		>
			<div className="relative z-10 w-full">{children}</div>
		</div>
	);
};

export default StarterChatWrapper;
