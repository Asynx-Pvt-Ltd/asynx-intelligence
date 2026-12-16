'use client';

import { useAuth, useSession } from '@clerk/nextjs';
import { Loader2 } from 'lucide-react';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import OrganizationGate from '@/src/components/auth/OrganizationGate';
import KeyboardShortcutsDialog from '@/src/components/chat/KeyboardShortcutsDialog';
import Logo from '@/src/components/ui/logo';
import ChatNavbar from '@/src/features/chat/components/chatArea/chatNavbar';
import { abortAllThreadStreams } from '@/src/features/chat/lib/threadStreamManager';
import HomeNavbar from '@/src/features/home/components/homeNavbar';
import Sidebar from '@/src/features/home/components/sidebar';
import { isMacPlatform } from '@/src/lib/utils';
import { useChatStore } from '@/src/stores/chat/chatStore';
import { useUploadStore } from '@/src/stores/document/uploadStore';
import { useOrgAiConfigStore } from '@/src/stores/org/orgAiConfigStore';

function resetTenantSessionState() {
	abortAllThreadStreams();
	useUploadStore.getState().clearFiles();
	useChatStore.getState().clearPendingPrompt();
	useChatStore.getState().bumpConversationsDirty();
	useOrgAiConfigStore.getState().reset();
}

export default function AppShell({ children }: { children: React.ReactNode }) {
	const [settingsOpen, setSettingsOpen] = useState(false);
	const router = useRouter();
	const pathname = usePathname();
	const { isLoaded, isSignedIn, userId, orgId } = useAuth();
	const { isLoaded: isSessionLoaded, session } = useSession();
	const effectiveLoaded = isLoaded && isSessionLoaded;
	const effectiveUserId = userId ?? session?.user?.id ?? null;
	const effectiveSignedIn = Boolean(isSignedIn || effectiveUserId);
	const prevSessionRef = useRef<{
		userId: string;
		orgId: string | null;
	} | null>(null);

	const isChatRoute =
		pathname?.startsWith('/chat') || pathname?.includes('/chat/');

	useEffect(() => {
		if (!effectiveLoaded) return;

		if (!effectiveSignedIn || !effectiveUserId) {
			if (prevSessionRef.current !== null) {
				resetTenantSessionState();
				prevSessionRef.current = null;
			}
			return;
		}

		const nextOrgId = orgId ?? null;
		const prev = prevSessionRef.current;
		if (prev && (prev.userId !== effectiveUserId || prev.orgId !== nextOrgId)) {
			resetTenantSessionState();
			if (
				prev.orgId !== null &&
				nextOrgId !== null &&
				prev.orgId !== nextOrgId &&
				isChatRoute
			) {
				router.replace('/workspace');
			}
		}
		prevSessionRef.current = { userId: effectiveUserId, orgId: nextOrgId };
	}, [effectiveLoaded, effectiveSignedIn, effectiveUserId, orgId, isChatRoute, router]);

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

	if (!effectiveLoaded) {
		return (
			<div
				className="flex h-screen w-full flex-col items-center justify-center gap-3 bg-background"
				aria-busy="true"
				aria-label="Loading Keystone workspace"
			>
				<div className="flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-card text-primary shadow-xs">
					<Logo className="w-5 h-5" />
				</div>
				<div className="flex items-center gap-2 text-[12.5px] text-muted-foreground">
					<Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
					<span>Preparing workspace…</span>
				</div>
			</div>
		);
	}

	if (!effectiveSignedIn) {
		return null;
	}

	if (!orgId) {
		return <OrganizationGate />;
	}

	return (
		<div className="flex h-screen w-full overflow-hidden bg-background">
			{/* Desktop & mobile navigation sidebar */}
			<Sidebar
				className="shrink-0 z-20"
				onNewChat={() => router.push('/workspace')}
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
