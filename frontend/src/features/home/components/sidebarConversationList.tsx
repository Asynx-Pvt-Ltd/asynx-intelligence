'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { RotateCcw } from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/src/lib/utils';
import ConversationActionsMenu from '@/src/components/chat/ConversationActionsMenu';
import type { Conversation } from '@/src/features/chat/types/chatHistory';
import { useSlowLoadingHint } from '@/src/hooks/useSlowLoadingHint';
import { useChatThreadStore } from '@/src/stores/chat/chatThreadStore';

type Group = { label: string; chats: Conversation[] };

function groupByDate(chats: Conversation[]): Group[] {
	const now = new Date();
	const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
	const yesterday = new Date(today);
	yesterday.setDate(yesterday.getDate() - 1);
	const sevenDaysAgo = new Date(today);
	sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

	const groups: Group[] = [
		{ label: 'Today', chats: [] },
		{ label: 'Yesterday', chats: [] },
		{ label: 'Last 7 days', chats: [] },
		{ label: 'Older', chats: [] },
	];

	for (const chat of chats) {
		const d = new Date(chat.updated_at || chat.created_at);
		const day = new Date(d.getFullYear(), d.getMonth(), d.getDate());

		if (day >= today) groups[0].chats.push(chat);
		else if (day >= yesterday) groups[1].chats.push(chat);
		else if (day >= sevenDaysAgo) groups[2].chats.push(chat);
		else groups[3].chats.push(chat);
	}

	return groups.filter((g) => g.chats.length > 0);
}

interface SidebarConversationListProps {
	chats: Conversation[];
	search: string;
	pathname: string;
	isLoading?: boolean;
	error?: string | null;
	onRetry?: () => void;
	onSelectChat?: () => void;
}

const SKELETON_WIDTHS = ['78%', '62%', '86%', '54%', '72%'] as const;

export default function SidebarConversationList({
	chats,
	search,
	pathname,
	isLoading = false,
	error = null,
	onRetry,
	onSelectChat,
}: SidebarConversationListProps) {
	const [hoveredId, setHoveredId] = useState<string | null>(null);
	const isColdStarting = useSlowLoadingHint(isLoading && chats.length === 0, 2000);

	if (isLoading && chats.length === 0) {
		return (
			<div className="space-y-2 px-1 py-2" aria-busy="true" aria-label="Loading threads">
				{isColdStarting && (
					<p className="px-1.5 pb-1 text-[11px] text-sidebar-foreground/65 animate-pulse">
						Waking AI workspace…
					</p>
				)}
				{SKELETON_WIDTHS.map((width, idx) => (
					<div key={idx} className="flex items-center px-1.5 py-1.5">
						<div className="h-3.5 rounded-md shimmer" style={{ width }} />
					</div>
				))}
			</div>
		);
	}

	if (error && chats.length === 0) {
		return (
			<div className="px-2.5 py-8 text-center space-y-2.5">
				<p className="text-[12px] text-sidebar-foreground/70">{error}</p>
				{onRetry && (
					<button
						type="button"
						onClick={onRetry}
						className="inline-flex items-center gap-1.5 rounded-lg border border-sidebar-border px-2.5 py-1 text-[11.5px] font-medium text-sidebar-foreground-active hover:bg-sidebar-accent cursor-pointer transition-colors"
					>
						<RotateCcw className="h-3 w-3" />
						<span>Retry</span>
					</button>
				)}
			</div>
		);
	}

	const filteredChats = chats.filter((c) =>
		c.title?.toLowerCase().includes(search.toLowerCase()),
	);
	const groups = groupByDate(filteredChats);

	if (groups.length === 0) {
		return (
			<p className="px-2 py-10 text-[12px] text-sidebar-foreground/55 text-center">
				{search ? 'No matches' : 'No threads yet'}
			</p>
		);
	}

	return (
		<div className="space-y-5">
			{groups.map((group) => (
				<div key={group.label}>
					<div className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-widest text-sidebar-foreground/45">
						{group.label}
					</div>

					<div className="space-y-0.5">
						{group.chats.map((chat, i) => {
							const isActive = pathname === `/chat/${chat.id}`;
							const isLastInGroup = i === group.chats.length - 1;
							const isHovered = hoveredId === chat.id;

							return (
								<Link
									key={chat.id}
									href={
										chat.model_name
											? `/chat/${chat.id}?model=${encodeURIComponent(chat.model_name)}`
											: `/chat/${chat.id}`
									}
									onClick={onSelectChat}
									onMouseEnter={() => setHoveredId(chat.id)}
									onMouseLeave={() =>
										setHoveredId((p) => (p === chat.id ? null : p))
									}
									title={chat.title || 'Untitled Thread'}
									className={cn(
										'relative group flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-[13px] min-w-0',
										'transition-colors duration-150',
										isActive
											? 'bg-sidebar-accent text-sidebar-foreground-active font-medium'
											: 'text-sidebar-foreground hover:bg-sidebar-accent/75 hover:text-sidebar-foreground-active',
									)}
								>
									{isActive && (
										<motion.span
											initial={{ opacity: 0, scaleY: 0.4 }}
											animate={{ opacity: 1, scaleY: 1 }}
											transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
											className="absolute left-0 top-1/2 -translate-y-1/2 h-4 w-0.5 rounded-r-full bg-sidebar-primary"
										/>
									)}
									<span className="line-clamp-1 flex-1 text-left pl-0.5">
										{chat.title || 'Untitled Thread'}
									</span>

									<ThreadStatusIndicator chatId={chat.id} />

									<RowMenuWrapper
										chatId={chat.id}
										chatTitle={chat.title || ''}
										isActive={isActive}
										isLastInGroup={isLastInGroup}
										isHovered={isHovered}
									/>
								</Link>
							);
						})}
					</div>
				</div>
			))}
		</div>
	);
}

const ThreadStatusIndicator = ({ chatId }: { chatId: string }) => {
	const isStreaming = useChatThreadStore(
		(state) => state.threads[chatId]?.status === 'streaming',
	);
	const hasBackgroundError = useChatThreadStore(
		(state) => state.threads[chatId]?.hasBackgroundError ?? false,
	);

	if (isStreaming) {
		return (
			<span
				title="Generating response"
				className="relative flex h-2 w-2 shrink-0 items-center justify-center"
			>
				<span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-sidebar-primary opacity-55 motion-reduce:animate-none" />
				<span className="relative inline-flex h-2 w-2 rounded-full bg-sidebar-primary" />
				<span className="sr-only">Generating response</span>
			</span>
		);
	}

	if (hasBackgroundError) {
		return (
			<span
				title="Response failed"
				className="inline-flex h-1.5 w-1.5 shrink-0 rounded-full bg-destructive"
			>
				<span className="sr-only">Response failed</span>
			</span>
		);
	}

	return null;
};

const RowMenuWrapper = ({
	chatId,
	chatTitle,
	isActive,
	isLastInGroup,
	isHovered,
}: {
	chatId: string;
	chatTitle: string;
	isActive: boolean;
	isLastInGroup: boolean;
	isHovered: boolean;
}) => {
	const [menuOpen, setMenuOpen] = useState(false);
	const shouldShow = isActive || isHovered || menuOpen;

	return (
		<div
			className={cn(
				'shrink-0 w-5 h-5 flex items-center justify-center',
				'opacity-0 transition-opacity duration-150',
				shouldShow && 'opacity-100',
			)}
			onClick={(e) => {
				e.preventDefault();
				e.stopPropagation();
			}}
		>
			<ConversationActionsMenu
				conversationId={chatId}
				currentTitle={chatTitle}
				placement={isLastInGroup ? 'top' : 'bottom'}
				className={cn(
					'h-5 w-5 flex items-center justify-center rounded',
					'text-sidebar-foreground/60 hover:text-sidebar-foreground-active hover:bg-sidebar-border',
				)}
				onOpenChange={setMenuOpen}
			/>
		</div>
	);
};
