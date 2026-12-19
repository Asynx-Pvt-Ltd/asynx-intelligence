'use client';

import { cn } from '@/src/lib/utils';
import { useChatStore } from '@/src/stores/chat/chatStore';
import { useChatSidebarStore } from '@/src/stores/chat/chatSidebarStore';
import { useChatThreadStore } from '@/src/stores/chat/chatThreadStore';
import { CustodyPill } from '@/src/components/chat/CustodyNotice';
import { HelpMenuButton } from '@/src/components/tutorial/HelpMenuButton';
import { useAuth } from '@clerk/nextjs';
import { motion } from 'framer-motion';
import { Check, FileText, Loader2, PanelLeft, Pencil, X } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { getConversation, updateConversation } from '@/src/features/chat/lib/chatHistory';
import type { Conversation } from '@/src/features/chat/types/chatHistory';
import ConversationActionsMenu from '@/src/components/chat/ConversationActionsMenu';
import { useSlowLoadingHint } from '@/src/hooks/useSlowLoadingHint';

interface ChatNavbarProps {
	chatId: string;
	className?: string;
}

export default function ChatNavbar({ chatId, className }: ChatNavbarProps) {
	const [conversation, setConversation] = useState<Conversation | null>(null);
	const [isLoading, setIsLoading] = useState(true);
	const [isEditingTitle, setIsEditingTitle] = useState(false);
	const [editedTitle, setEditedTitle] = useState('');
	const [isSavingTitle, setIsSavingTitle] = useState(false);

	const titleInputRef = useRef<HTMLInputElement>(null);
	const savingRef = useRef(false);
	const focusTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
	const { isLoaded, isSignedIn, orgId } = useAuth();
	const searchParams = useSearchParams();
	const bumpConversationsDirty = useChatStore((s) => s.bumpConversationsDirty);
	const openMobile = useChatSidebarStore((s) => s.openMobile);
	const threadVectorIndex = useChatThreadStore(
		(s) => s.threads[chatId]?.vectorIndex,
	);

	const activeModelId = searchParams.get('model') ?? conversation?.model_name;
	const isSlowLoading = useSlowLoadingHint(isLoading, 2000);
	const hasDocumentContext = Boolean(
		threadVectorIndex || conversation?.vector_index,
	);

	useEffect(() => {
		return () => {
			if (focusTimerRef.current !== null) {
				clearTimeout(focusTimerRef.current);
			}
		};
	}, []);

	const [prevChatKey, setPrevChatKey] = useState(`${chatId}:${isLoaded}:${isSignedIn}:${orgId ?? ''}`);
	const chatKey = `${chatId}:${isLoaded}:${isSignedIn}:${orgId ?? ''}`;
	if (prevChatKey !== chatKey) {
		setPrevChatKey(chatKey);
		setIsEditingTitle(false);
		setEditedTitle('');
		setConversation(null);
		if (!isLoaded || !isSignedIn || !orgId || !chatId) {
			setIsLoading(!isLoaded);
		}
	}

	useEffect(() => {
		if (!isLoaded || !isSignedIn || !orgId || !chatId) {
			return;
		}

		let mounted = true;
		const fetchConversation = async () => {
			setIsLoading(true);
			try {
				const data = await getConversation(chatId);
				if (mounted) setConversation(data);
			} catch {
				/* no-op */
			} finally {
				if (mounted) setIsLoading(false);
			}
		};

		void fetchConversation();
		return () => {
			mounted = false;
		};
	}, [chatId, isLoaded, isSignedIn, orgId]);

	const startEditingTitle = () => {
		setEditedTitle(conversation?.title ?? '');
		setIsEditingTitle(true);
		if (focusTimerRef.current !== null) {
			clearTimeout(focusTimerRef.current);
		}
		focusTimerRef.current = setTimeout(() => {
			focusTimerRef.current = null;
			titleInputRef.current?.select();
		}, 0);
	};

	const cancelEditingTitle = () => {
		setIsEditingTitle(false);
		setEditedTitle('');
	};

	const saveTitle = async () => {
		if (savingRef.current) return;
		const trimmed = editedTitle.trim();
		if (!trimmed || trimmed === conversation?.title) {
			cancelEditingTitle();
			return;
		}
		savingRef.current = true;
		setIsSavingTitle(true);
		try {
			await updateConversation(chatId, { title: trimmed });
			setConversation((prev) => (prev ? { ...prev, title: trimmed } : null));
			bumpConversationsDirty();
		} catch {
			/* revert silently */
		} finally {
			savingRef.current = false;
			setIsSavingTitle(false);
			setIsEditingTitle(false);
		}
	};

	const handleTitleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
		if (e.key === 'Enter') {
			e.preventDefault();
			void saveTitle();
		}
		if (e.key === 'Escape') cancelEditingTitle();
	};

	return (
		<motion.header
			initial={{ opacity: 0, y: -4 }}
			animate={{ opacity: 1, y: 0 }}
			transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
			className={cn(
				'flex h-12 shrink-0 items-center justify-between gap-3 px-4 md:px-5',
				'bg-background/85 backdrop-blur-md border-b border-border',
				className,
			)}
		>
			{/* Left: mobile drawer trigger + inline editable title */}
			<div className="flex items-center gap-2 min-w-0 flex-1">
				<button
					type="button"
					onClick={openMobile}
					aria-label="Open navigation"
					className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground transition-colors md:hidden"
				>
					<PanelLeft className="h-4 w-4" />
				</button>

				<div className="min-w-0 flex-1">
					{isLoading ? (
						<div className="flex items-center gap-2.5">
							<div className="h-4 w-36 rounded shimmer" />
							{isSlowLoading && (
								<span className="hidden sm:inline text-[11px] text-muted-foreground/75">
									Waking AI workspace…
								</span>
							)}
						</div>
					) : isEditingTitle ? (
						<div className="flex items-center gap-1.5">
							<input
								ref={titleInputRef}
								value={editedTitle}
								onChange={(e) => setEditedTitle(e.target.value)}
								onKeyDown={handleTitleKeyDown}
								onBlur={() => void saveTitle()}
								className={cn(
									'h-7 min-w-0 flex-1 max-w-xs rounded-lg px-2.5 text-[13px] font-medium',
									'bg-muted border border-border text-foreground',
									'outline-none focus:ring-1 focus:ring-ring',
								)}
								autoFocus
								aria-label="Edit conversation title"
							/>
							<button
								type="button"
								onMouseDown={(e) => {
									e.preventDefault();
									void saveTitle();
								}}
								disabled={isSavingTitle}
								aria-label="Save title"
								className="flex h-7 w-7 items-center justify-center rounded-lg text-primary hover:bg-primary-subtle transition-colors"
							>
								{isSavingTitle ? (
									<Loader2 className="h-3.5 w-3.5 animate-spin" />
								) : (
									<Check className="h-3.5 w-3.5" />
								)}
							</button>
							<button
								type="button"
								onMouseDown={(e) => {
									e.preventDefault();
									cancelEditingTitle();
								}}
								aria-label="Cancel editing"
								className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted transition-colors"
							>
								<X className="h-3.5 w-3.5" />
							</button>
						</div>
					) : (
						<button
							type="button"
							onClick={startEditingTitle}
							className={cn(
								'group flex items-center gap-1.5 rounded-lg px-1.5 py-1 -ml-1.5 cursor-pointer',
								'text-[13.5px] font-medium text-foreground truncate max-w-xs sm:max-w-md',
								'hover:bg-muted/60 transition-colors duration-150',
								'outline-none focus-visible:ring-1 focus-visible:ring-ring',
							)}
							title="Click to rename thread"
							aria-label="Edit conversation title"
						>
							<span className="truncate">
								{conversation?.title || 'New thread'}
							</span>
							<Pencil className="h-3 w-3 text-muted-foreground shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
						</button>
					)}
				</div>
			</div>

			{/* Right: document context badge + subtle model pill + actions menu */}
			<div className="flex items-center gap-2 shrink-0">
				{hasDocumentContext && (
					<span className="hidden md:inline-flex items-center gap-1.5 px-1.5 text-[11.5px] text-muted-foreground">
						<FileText className="h-3 w-3 text-primary shrink-0" />
						<span>RAG active</span>
					</span>
				)}

				<div data-tour="tour-model-selector">
					<CustodyPill modelId={activeModelId} className="hidden sm:inline-flex" />
				</div>

				<HelpMenuButton showTourAnchor align="end" className="h-7 w-7" />

				<ConversationActionsMenu
					conversationId={chatId}
					currentTitle={conversation?.title ?? ''}
					onTitleUpdated={(t) =>
						setConversation((prev) => (prev ? { ...prev, title: t } : null))
					}
					className="h-7 w-7"
				/>
			</div>
		</motion.header>
	);
}
