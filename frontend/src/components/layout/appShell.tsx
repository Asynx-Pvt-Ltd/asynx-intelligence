'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import ChatNavbar from '@/src/features/chat/components/chatArea/chatNavbar';
import HomeNavbar from '@/src/features/home/components/homeNavbar';
import Sidebar from '@/src/features/home/components/sidebar';
import KeyboardShortcutsDialog from '@/src/components/chat/KeyboardShortcutsDialog';
import { isMacPlatform } from '@/src/lib/utils';

export default function AppShell({ children }: { children: React.ReactNode }) {
	const [settingsOpen, setSettingsOpen] = useState(false);
	const router = useRouter();
	const pathname = usePathname();

	const isChatRoute =
		pathname?.startsWith('/chat') || pathname?.includes('/chat/');

	let chatId: string | null = null;
	if (isChatRoute && pathname) {
		const segs = pathname.split('/');
		const idx = segs.findIndex((s) => s === 'chat');
		if (idx !== -1 && idx + 1 < segs.length) chatId = segs[idx + 1];
	}

	useEffect(() => {
		const handler = (e: KeyboardEvent) => {
			const modKey = isMacPlatform() ? e.metaKey : e.ctrlKey;
			if (modKey && e.key === '/') {
				e.preventDefault();
				setSettingsOpen((prev) => !prev);
			}
		};
		window.addEventListener('keydown', handler);
		return () => window.removeEventListener('keydown', handler);
	}, []);

	return (
		<div className="flex h-screen w-full overflow-hidden bg-background">
			{/* Desktop & mobile navigation sidebar */}
			<Sidebar
				className="shrink-0 z-20"
				onNewChat={() => router.push('/')}
				onOpenSettings={() => setSettingsOpen(true)}
			/>

			{/* Main content panel */}
			<div className="relative flex flex-1 flex-col min-w-0 overflow-hidden bg-background">
				{isChatRoute && chatId ? (
					<ChatNavbar chatId={chatId} className="sticky top-0 z-30" />
				) : (
					<HomeNavbar className="sticky top-0 z-30" />
				)}

				<main className="flex-1 overflow-hidden bg-chat-screen">
					{children}
				</main>
			</div>

			{/* Keyboard shortcuts dialog */}
			<KeyboardShortcutsDialog
				open={settingsOpen}
				onOpenChange={setSettingsOpen}
			/>
		</div>
	);
}
