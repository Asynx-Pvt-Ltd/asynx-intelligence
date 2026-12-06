import React from 'react';
import { cn } from '@/src/lib/utils';

const StarterChatWrapper = ({ children }: { children: React.ReactNode }) => {
	return (
		<div
			className={cn(
				'relative flex h-full w-full flex-col items-center justify-safe-center overflow-y-auto px-4 py-10 md:py-14',
				'bg-chat-screen scrollbar-thin',
			)}
		>
			<div className="relative z-10 my-auto w-full">{children}</div>
		</div>
	);
};

export default StarterChatWrapper;
