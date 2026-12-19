'use client';

import WorkspaceSearchDialog from '@/src/components/chat/WorkspaceSearchDialog';
import { HelpMenuButton } from '@/src/components/tutorial/HelpMenuButton';
import Logo from '@/src/components/ui/logo';
import { ThemeToggle } from '@/src/components/ui/themeToggle';
import { cn, isMacPlatform } from '@/src/lib/utils';
import { useChatSidebarStore } from '@/src/stores/chat/chatSidebarStore';
import { useChatStore } from '@/src/stores/chat/chatStore';
import { OrganizationSwitcher, useAuth, UserButton } from '@clerk/nextjs';
import { AnimatePresence, motion } from 'framer-motion';
import {
	FileText,
	MessageSquarePlus,
	PanelLeft,
	Search,
	Settings,
	X,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { getConversations } from '@/src/features/chat/lib/chatHistory';
import type { Conversation } from '@/src/features/chat/types/chatHistory';
import SidebarConversationList from '@/src/features/home/components/sidebarConversationList';

interface SidebarProps {
	className?: string;
	style?: React.CSSProperties;
	onNewChat: () => void;
}

const iconBtn = cn(
	'flex h-8 w-8 items-center justify-center rounded-lg cursor-pointer',
	'text-sidebar-foreground hover:text-sidebar-foreground-active',
	'hover:bg-sidebar-accent active:scale-[0.95] transition-all duration-150',
);

const Sidebar = ({
	className = '',
	style = {},
	onNewChat,
}: SidebarProps) => {
	const pathname = usePathname();
	const { isLoaded, isSignedIn, orgId } = useAuth();
	const [chats, setChats] = useState<Conversation[]>([]);
	const [isLoadingChats, setIsLoadingChats] = useState(true);
	const [chatsError, setChatsError] = useState<string | null>(null);
	const [retryTick, setRetryTick] = useState(0);
	const [workspaceSearchOpen, setWorkspaceSearchOpen] = useState(false);

	const conversationsDirty = useChatStore((s) => s.conversationsDirty);
	const isOpen = useChatSidebarStore((state) => state.isOpen);
	const toggle = useChatSidebarStore((state) => state.toggle);
	const isMobileOpen = useChatSidebarStore((state) => state.isMobileOpen);
	const closeMobile = useChatSidebarStore((state) => state.closeMobile);

	const [prevAuthKey, setPrevAuthKey] = useState(`${isLoaded}:${isSignedIn}:${orgId ?? ''}`);
	const authKey = `${isLoaded}:${isSignedIn}:${orgId ?? ''}`;
	if (prevAuthKey !== authKey) {
		setPrevAuthKey(authKey);
		if (!isLoaded) {
			setIsLoadingChats(true);
		} else if (!isSignedIn || !orgId) {
			setChats([]);
			setChatsError(null);
			setIsLoadingChats(false);
		}
	}

	useEffect(() => {
		if (!isLoaded || !isSignedIn || !orgId) {
			return;
		}

		let cancelled = false;

		const fetchConversations = async () => {
			setIsLoadingChats(true);
			setChatsError(null);
			try {
				const convs: Conversation[] = await getConversations();
				if (!cancelled) {
					setChats(convs);
					setChatsError(null);
				}
			} catch (err) {
				if (!cancelled) {
					setChatsError(
						err instanceof Error ? err.message : 'Unable to load threads.',
					);
				}
			} finally {
				if (!cancelled) {
					setIsLoadingChats(false);
				}
			}
		};
		void fetchConversations();
		return () => {
			cancelled = true;
		};
	}, [conversationsDirty, isLoaded, isSignedIn, orgId, retryTick]);

	useEffect(() => {
		closeMobile();
	}, [pathname, closeMobile]);

	useEffect(() => {
		const handler = (e: KeyboardEvent) => {
			const modKey = isMacPlatform() ? e.metaKey : e.ctrlKey;
			if (modKey && e.key.toLowerCase() === 'k') {
				e.preventDefault();
				setWorkspaceSearchOpen((prev) => !prev);
			}
		};
		window.addEventListener('keydown', handler);
		return () => window.removeEventListener('keydown', handler);
	}, []);

	const renderConversationsPanel = (isMobile: boolean) => (
		<div className="flex flex-1 flex-col min-w-0 overflow-hidden">
			{/* Brand header */}
			<div className="flex items-center justify-between px-3.5 pt-4 pb-3 shrink-0">
				<div className="flex items-center gap-2 min-w-0">
					<div className="flex h-6 w-6 shrink-0 items-center justify-center text-sidebar-primary">
						<Logo className="w-4 h-4" enableRedirect />
					</div>
					<span className="truncate text-[13px] font-semibold tracking-tight text-sidebar-foreground-active">
						Keystone
					</span>
				</div>

				<div className="flex items-center gap-1 shrink-0">
					<button
						type="button"
						onClick={() => {
							onNewChat();
							if (isMobile) closeMobile();
						}}
						title="New thread"
						aria-label="New thread"
						className={cn(
							'flex items-center gap-1 rounded-lg px-2 py-1 cursor-pointer',
							'text-[11.5px] font-medium text-sidebar-primary',
							'hover:bg-sidebar-accent transition-colors duration-150',
						)}
					>
						<MessageSquarePlus className="h-3.5 w-3.5" />
						<span>New</span>
					</button>

					{isMobile && (
						<button
							type="button"
							onClick={closeMobile}
							aria-label="Close navigation"
							className={iconBtn}
						>
							<X className="h-4 w-4" />
						</button>
					)}
				</div>
			</div>

			{/* Mobile primary navigation links */}
			{isMobile && (
				<div className="px-2.5 pb-2 grid grid-cols-2 gap-1.5 shrink-0">
					<Link
						href="/documents"
						onClick={closeMobile}
						className={cn(
							'flex items-center gap-2 rounded-lg px-2.5 py-2 text-[12.5px] font-medium transition-colors',
							pathname === '/documents'
								? 'bg-sidebar-accent text-sidebar-primary'
								: 'text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-foreground-active',
						)}
					>
						<FileText className="h-3.5 w-3.5" />
						<span>Documents</span>
					</Link>
					<Link
						href="/settings"
						onClick={closeMobile}
						className={cn(
							'flex items-center gap-2 rounded-lg px-2.5 py-2 text-[12.5px] font-medium transition-colors',
							pathname === '/settings'
								? 'bg-sidebar-accent text-sidebar-primary'
								: 'text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-foreground-active',
						)}
					>
						<Settings className="h-3.5 w-3.5" />
						<span>Settings</span>
					</Link>
				</div>
			)}

			{/* Global Search Trigger */}
			<div className="px-2.5 pb-3 shrink-0">
				<button
					type="button"
					onClick={() => {
						setWorkspaceSearchOpen(true);
						if (isMobile) closeMobile();
					}}
					aria-label="Search workspace (⌘K)"
					className={cn(
						'flex w-full h-8 items-center justify-between gap-2 rounded-lg px-2.5 text-[12.5px] cursor-pointer',
						'bg-background/60 border border-sidebar-border/60',
						'text-sidebar-foreground/60 hover:text-sidebar-foreground-active hover:border-sidebar-primary/40',
						'transition-all duration-150',
					)}
				>
					<span className="flex items-center gap-2 min-w-0">
						<Search className="h-3.5 w-3.5 shrink-0" />
						<span className="truncate">Search…</span>
					</span>
					<kbd className="hidden sm:inline-flex h-4.5 items-center rounded border border-sidebar-border/70 bg-sidebar/80 px-1 font-mono text-[10px] text-sidebar-foreground/65">
						⌘K
					</kbd>
				</button>
			</div>

			{/* Conversation list */}
			<div className="flex-1 overflow-y-auto px-2 pb-3 scrollbar-thin">
				<SidebarConversationList
					chats={chats}
					search=""
					pathname={pathname}
					isLoading={isLoadingChats}
					error={chatsError}
					onRetry={() => setRetryTick((prev) => prev + 1)}
					onSelectChat={isMobile ? closeMobile : undefined}
				/>
			</div>

			{/* Mobile bottom footer controls */}
			{isMobile && (
				<div className="flex items-center justify-between border-t border-sidebar-border/70 px-3 py-2.5 shrink-0">
					<OrganizationSwitcher
						hidePersonal
						afterSelectOrganizationUrl="/workspace"
						afterCreateOrganizationUrl="/workspace"
						afterLeaveOrganizationUrl="/workspace"
						appearance={{
							elements: {
								rootBox: 'flex items-center',
								organizationSwitcherTrigger:
									'flex h-8 items-center gap-1.5 rounded-lg border border-sidebar-border/60 bg-background/60 px-2 text-xs',
							},
						}}
					/>
					<div className="flex items-center gap-1">
						<HelpMenuButton
							side="top"
							align="end"
							onAction={closeMobile}
							className="text-sidebar-foreground hover:text-sidebar-foreground-active hover:bg-sidebar-accent"
						/>
						<ThemeToggle side="top" />
						<UserButton
							appearance={{
								elements: {
									rootBox: 'flex h-8 w-8 items-center justify-center',
									avatarBox: 'h-6 w-6 rounded-full',
								},
							}}
						/>
					</div>
				</div>
			)}
		</div>
	);

	return (
		<>
			{/* Desktop two-tier sidebar */}
			<aside
				className={cn(
					'hidden md:flex h-screen shrink-0 flex-row bg-sidebar',
					'border-r border-sidebar-border/70',
					'transition-[width] duration-200 ease-out',
					isOpen ? 'w-[264px]' : 'w-[52px]',
					className,
				)}
				style={style}
			>
				{/* Icon rail */}
				<div className="flex w-[52px] shrink-0 flex-col items-center justify-between py-3 px-1.5">
					<div className="flex flex-col items-center gap-1">
						<div className="mb-0.5 flex h-8 w-8 items-center justify-center text-sidebar-primary">
							<Logo enableRedirect className="w-5 h-5 cursor-pointer" />
						</div>

						<button
							type="button"
							onClick={toggle}
							title={isOpen ? 'Collapse sidebar' : 'Expand sidebar'}
							aria-label={isOpen ? 'Collapse sidebar' : 'Expand sidebar'}
							aria-expanded={isOpen}
							className={iconBtn}
						>
							<PanelLeft className="h-4 w-4" />
						</button>

						<button
							type="button"
							onClick={onNewChat}
							data-tour="tour-new-chat"
							title="New thread"
							aria-label="New thread"
							className={iconBtn}
						>
							<MessageSquarePlus className="h-4 w-4" />
						</button>

						<button
							type="button"
							onClick={() => setWorkspaceSearchOpen(true)}
							title="Search workspace (⌘K)"
							aria-label="Search workspace"
							className={iconBtn}
						>
							<Search className="h-4 w-4" />
						</button>

						<div className="my-1 h-px w-5 bg-sidebar-border" aria-hidden />

						<Link
							href="/documents"
							data-tour="tour-documents"
							title="Documents"
							aria-label="Documents"
							className={cn(
								iconBtn,
								pathname === '/documents' &&
									'bg-sidebar-accent text-sidebar-primary',
							)}
						>
							<FileText className="h-4 w-4" />
						</Link>

						<Link
							href="/settings"
							data-tour="tour-settings"
							title="Settings"
							aria-label="Settings"
							className={cn(
								iconBtn,
								pathname === '/settings' &&
									'bg-sidebar-accent text-sidebar-primary',
							)}
						>
							<Settings className="h-4 w-4" />
						</Link>
					</div>

					<div className="flex flex-col items-center gap-1.5 pb-1">
						<HelpMenuButton
							side="right"
							align="end"
							className={iconBtn}
						/>

						<ThemeToggle className="text-sidebar-foreground hover:text-sidebar-foreground-active hover:bg-sidebar-accent" />

						<div className={cn(iconBtn, 'p-0')}>
							<OrganizationSwitcher
								hidePersonal
								afterSelectOrganizationUrl="/workspace"
								afterCreateOrganizationUrl="/workspace"
								afterLeaveOrganizationUrl="/workspace"
								appearance={{
									elements: {
										rootBox: 'flex h-8 w-8 items-center justify-center',
										organizationSwitcherTrigger:
											'flex h-8 w-8 items-center justify-center rounded-lg border border-sidebar-border/60 bg-transparent p-0 hover:border-sidebar-border transition-colors',
										organizationPreview: 'hidden',
										organizationAvatarBox: 'h-4 w-4',
										organizationSwitcherTriggerIcon:
											'h-3 w-3 text-sidebar-foreground',
									},
								}}
							/>
						</div>

						<div className={cn(iconBtn, 'p-0')}>
							<UserButton
								appearance={{
									elements: {
										rootBox: 'flex h-8 w-8 items-center justify-center',
										avatarBox: 'h-6 w-6 rounded-full',
										userButtonTrigger:
											'flex h-8 w-8 items-center justify-center rounded-lg',
									},
								}}
							/>
						</div>
					</div>
				</div>

				{/* Expandable conversation panel */}
				<div
					className={cn(
						'flex flex-1 flex-col min-w-0 overflow-hidden',
						'border-l border-sidebar-border/70',
						'transition-opacity duration-150',
						!isOpen && 'pointer-events-none opacity-0',
					)}
				>
					{renderConversationsPanel(false)}
				</div>
			</aside>

			{/* Mobile slide-over drawer */}
			<AnimatePresence>
				{isMobileOpen && (
					<div className="fixed inset-0 z-50 flex md:hidden">
						<motion.div
							initial={{ opacity: 0 }}
							animate={{ opacity: 1 }}
							exit={{ opacity: 0 }}
							transition={{ duration: 0.15 }}
							onClick={closeMobile}
							className="fixed inset-0 bg-black/40 backdrop-blur-[1px]"
							aria-hidden
						/>

						<motion.aside
							initial={{ x: '-100%' }}
							animate={{ x: 0 }}
							exit={{ x: '-100%' }}
							transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
							role="dialog"
							aria-label="Workspace navigation"
							aria-modal="true"
							className="relative z-10 flex h-full w-[285px] max-w-[85vw] flex-col bg-sidebar border-r border-sidebar-border shadow-xl"
						>
							{renderConversationsPanel(true)}
						</motion.aside>
					</div>
				)}
			</AnimatePresence>

			<WorkspaceSearchDialog
				open={workspaceSearchOpen}
				onOpenChange={setWorkspaceSearchOpen}
			/>
		</>
	);
};

export default Sidebar;
