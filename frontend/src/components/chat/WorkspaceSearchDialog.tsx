'use client';

import { useAuth } from '@clerk/nextjs';
import {
	ArrowRight,
	FileText,
	Loader2,
	MessageSquare,
	MessageSquarePlus,
	Search,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from '@/src/components/ui/dialog';
import { API_ENDPOINTS } from '@/src/constants/api.constants';
import { createConversation } from '@/src/features/chat/lib/chatHistory';
import { getDocumentFormatLabel } from '@/src/features/documents/lib/documentUtils';
import { useDefaultModelPreference } from '@/src/hooks/useDefaultModelPreference';
import { useSlowLoadingHint } from '@/src/hooks/useSlowLoadingHint';
import { cn } from '@/src/lib/utils';
import { useChatStore } from '@/src/stores/chat/chatStore';
import { useChatThreadStore } from '@/src/stores/chat/chatThreadStore';
import { resolveOrgChatModel } from '@/src/stores/org/orgAiConfigStore';

interface SearchConversationHit {
	id: string;
	title: string;
	updated_at?: string | null;
	model_name?: string | null;
}

interface SearchMessageHit {
	id: string;
	message_id?: string;
	conversation_id: string;
	conversation_title?: string | null;
	content?: string;
	snippet?: string;
}

interface SearchDocumentHit {
	id: string;
	document_id?: string;
	file_name: string;
	department_name?: string | null;
	scope_type?: string | null;
}

interface WorkspaceSearchResponse {
	conversations: SearchConversationHit[];
	messages: SearchMessageHit[];
	documents: SearchDocumentHit[];
}

const EMPTY_RESULTS: WorkspaceSearchResponse = {
	conversations: [],
	messages: [],
	documents: [],
};

interface WorkspaceSearchDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
}

export default function WorkspaceSearchDialog({
	open,
	onOpenChange,
}: WorkspaceSearchDialogProps) {
	const router = useRouter();
	const { isLoaded, isSignedIn, orgId } = useAuth();
	const { defaultModel } = useDefaultModelPreference();
	const bumpConversationsDirty = useChatStore((s) => s.bumpConversationsDirty);
	const setPendingPrompt = useChatStore((s) => s.setPendingPrompt);

	const [query, setQuery] = useState('');
	const [results, setResults] =
		useState<WorkspaceSearchResponse>(EMPTY_RESULTS);
	const [isLoading, setIsLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [activeIndex, setActiveIndex] = useState(0);
	const [startingDocId, setStartingDocId] = useState<string | null>(null);
	const inputRef = useRef<HTMLInputElement>(null);

	const isColdStarting = useSlowLoadingHint(isLoading, 2000);

	const [prevOpen, setPrevOpen] = useState(open);
	if (prevOpen !== open) {
		setPrevOpen(open);
		if (!open) {
			setQuery('');
			setResults(EMPTY_RESULTS);
			setIsLoading(false);
			setError(null);
			setActiveIndex(0);
		}
	}

	const [prevQueryEmpty, setPrevQueryEmpty] = useState(true);
	const isQueryEmpty = query.trim().length === 0;
	if (isQueryEmpty !== prevQueryEmpty) {
		setPrevQueryEmpty(isQueryEmpty);
		if (isQueryEmpty) {
			setResults(EMPTY_RESULTS);
			setIsLoading(false);
			setError(null);
		}
	}

	useEffect(() => {
		if (!open) return;
		const timer = window.setTimeout(() => {
			inputRef.current?.focus();
		}, 15);
		return () => window.clearTimeout(timer);
	}, [open]);

	useEffect(() => {
		if (!open || !isLoaded || !isSignedIn || !orgId) return;

		const trimmed = query.trim();
		if (!trimmed) return;

		const controller = new AbortController();
		const timer = window.setTimeout(() => {
			setIsLoading(true);
			setError(null);

			void fetch(
				`${API_ENDPOINTS.NEXT_URL}/chat/search?q=${encodeURIComponent(trimmed)}`,
				{
					method: 'GET',
					cache: 'no-store',
					signal: controller.signal,
				},
			)
				.then(async (res) => {
					if (!res.ok) {
						const payload = (await res.json().catch(() => null)) as {
							error?: string;
						} | null;
						throw new Error(payload?.error || 'Search failed');
					}
					return (await res.json()) as Partial<WorkspaceSearchResponse>;
				})
				.then((data) => {
					if (controller.signal.aborted) return;
					setResults({
						conversations: Array.isArray(data?.conversations)
							? data.conversations
							: [],
						messages: Array.isArray(data?.messages)
							? data.messages.map((m) => ({
									...m,
									id: m.id ?? m.message_id ?? m.conversation_id,
								}))
							: [],
						documents: Array.isArray(data?.documents)
							? data.documents.map((d) => ({
									...d,
									id: d.id ?? d.document_id ?? d.file_name,
								}))
							: [],
					});
					setActiveIndex(0);
				})
				.catch((err) => {
					if (controller.signal.aborted) return;
					setError(
						err instanceof Error ? err.message : 'Unable to search workspace.',
					);
				})
				.finally(() => {
					if (!controller.signal.aborted) setIsLoading(false);
				});
		}, 220);

		return () => {
			window.clearTimeout(timer);
			controller.abort();
		};
	}, [open, query, isLoaded, isSignedIn, orgId]);

	const flattenedItems = useMemo(() => {
		const list: Array<
			| { kind: 'conversation'; item: SearchConversationHit }
			| { kind: 'message'; item: SearchMessageHit }
			| { kind: 'document'; item: SearchDocumentHit }
		> = [];
		for (const item of results.conversations) {
			list.push({ kind: 'conversation', item });
		}
		for (const item of results.messages) {
			list.push({ kind: 'message', item });
		}
		for (const item of results.documents) {
			list.push({ kind: 'document', item });
		}
		return list;
	}, [results]);

	const openConversation = (id: string, modelName?: string | null) => {
		onOpenChange(false);
		router.push(
			modelName
				? `/chat/${id}?model=${encodeURIComponent(modelName)}`
				: `/chat/${id}`,
		);
	};

	const openDocumentInVault = (fileName: string) => {
		onOpenChange(false);
		router.push(`/documents?q=${encodeURIComponent(fileName)}`);
	};

	const askDocumentInChat = async (doc: SearchDocumentHit) => {
		setStartingDocId(doc.id);
		try {
			const conversation = await createConversation({
				title: doc.file_name,
				is_draft: false,
			});
			useChatThreadStore.getState().setContextScope(conversation.id, {
				departmentIds: [],
				documentIds: [doc.id],
				strictGrounding: false,
			});
			const effectiveModel = await resolveOrgChatModel(orgId, defaultModel);
			bumpConversationsDirty();
			setPendingPrompt(`Summarize the key points from "${doc.file_name}"`);
			onOpenChange(false);
			router.push(
				`/chat/${conversation.id}?model=${encodeURIComponent(effectiveModel)}`,
			);
		} catch {
			setStartingDocId(null);
		}
	};

	const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
		if (flattenedItems.length === 0) return;

		if (e.key === 'ArrowDown') {
			e.preventDefault();
			setActiveIndex((prev) => (prev + 1) % flattenedItems.length);
		} else if (e.key === 'ArrowUp') {
			e.preventDefault();
			setActiveIndex(
				(prev) => (prev - 1 + flattenedItems.length) % flattenedItems.length,
			);
		} else if (e.key === 'Enter') {
			e.preventDefault();
			const selected = flattenedItems[activeIndex];
			if (!selected) return;
			if (selected.kind === 'conversation') {
				openConversation(selected.item.id, selected.item.model_name);
			} else if (selected.kind === 'message') {
				openConversation(selected.item.conversation_id);
			} else {
				openDocumentInVault(selected.item.file_name);
			}
		}
	};

	const hasQuery = query.trim().length > 0;
	const hasAnyResults = flattenedItems.length > 0;

	let runningIndex = 0;

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent
				showCloseButton={false}
				className="max-w-xl p-0 overflow-hidden gap-0 border-border/70"
			>
				<DialogHeader className="sr-only">
					<DialogTitle>Search workspace</DialogTitle>
					<DialogDescription>
						Search conversations, message history, and indexed vault documents
					</DialogDescription>
				</DialogHeader>

				{/* Search input bar */}
				<div className="flex items-center gap-3 border-b border-border/70 px-4 py-3">
					<Search className="h-4 w-4 text-muted-foreground shrink-0" />
					<input
						ref={inputRef}
						type="search"
						value={query}
						onChange={(e) => setQuery(e.target.value)}
						onKeyDown={handleKeyDown}
						placeholder="Search threads, message snippets, and vault documents…"
						aria-label="Search workspace"
						className="flex-1 bg-transparent text-[14px] text-foreground placeholder:text-muted-foreground/60 outline-none"
					/>
					{isLoading && (
						<Loader2 className="h-4 w-4 animate-spin text-primary shrink-0" />
					)}
					<kbd className="hidden sm:inline-flex h-5 items-center rounded border border-border/70 bg-muted/60 px-1.5 font-mono text-[10px] text-muted-foreground">
						ESC
					</kbd>
				</div>

				{/* Results body */}
				<div className="max-h-[60vh] overflow-y-auto p-2.5 space-y-4 scrollbar-thin">
					{!hasQuery ? (
						<div className="px-3 py-10 text-center space-y-1.5">
							<p className="text-[13px] font-medium text-foreground/85">
								Search your organization workspace
							</p>
							<p className="text-[12px] text-muted-foreground">
								Find past chat threads, quoted insights, or indexed Vault PDFs,
								spreadsheets, and decks.
							</p>
						</div>
					) : isLoading && !hasAnyResults ? (
						<div className="px-3 py-8 text-center space-y-1.5">
							<p className="text-[12.5px] text-muted-foreground">
								{isColdStarting
									? 'Waking AI workspace…'
									: 'Searching workspace…'}
							</p>
						</div>
					) : error ? (
						<p className="px-3 py-6 text-center text-[12.5px] text-destructive">
							{error}
						</p>
					) : !hasAnyResults ? (
						<p className="px-3 py-8 text-center text-[12.5px] text-muted-foreground">
							No results for &ldquo;{query.trim()}&rdquo;
						</p>
					) : (
						<>
							{results.conversations.length > 0 && (
								<div className="space-y-1">
									<p className="px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-widest text-muted-foreground/70">
										Conversations
									</p>
									{results.conversations.map((conv) => {
										const itemIdx = runningIndex++;
										const isActive = itemIdx === activeIndex;
										return (
											<button
												key={`conv-${conv.id}`}
												type="button"
												onMouseEnter={() => setActiveIndex(itemIdx)}
												onClick={() =>
													openConversation(conv.id, conv.model_name)
												}
												className={cn(
													'flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left cursor-pointer transition-colors',
													isActive ? 'bg-accent' : 'hover:bg-accent/60',
												)}
											>
												<div className="flex items-center gap-2.5 min-w-0">
													<MessageSquare className="h-3.5 w-3.5 shrink-0 text-primary" />
													<span className="truncate text-[13px] font-medium text-foreground">
														{conv.title || 'Untitled Thread'}
													</span>
												</div>
												<ArrowRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground/60" />
											</button>
										);
									})}
								</div>
							)}

							{results.messages.length > 0 && (
								<div className="space-y-1">
									<p className="px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-widest text-muted-foreground/70">
										Messages
									</p>
									{results.messages.map((msg) => {
										const itemIdx = runningIndex++;
										const isActive = itemIdx === activeIndex;
										const snippet = msg.snippet ?? msg.content ?? '';
										return (
											<button
												key={`msg-${msg.id}`}
												type="button"
												onMouseEnter={() => setActiveIndex(itemIdx)}
												onClick={() => openConversation(msg.conversation_id)}
												className={cn(
													'flex w-full items-start justify-between gap-3 rounded-xl px-3 py-2 text-left cursor-pointer transition-colors',
													isActive ? 'bg-accent' : 'hover:bg-accent/60',
												)}
											>
												<div className="min-w-0 flex-1">
													{msg.conversation_title && (
														<p className="truncate text-[11px] font-medium text-primary">
															{msg.conversation_title}
														</p>
													)}
													<p className="line-clamp-2 text-[12.5px] text-foreground/90">
														{snippet}
													</p>
												</div>
												<ArrowRight className="mt-1 h-3.5 w-3.5 shrink-0 text-muted-foreground/60" />
											</button>
										);
									})}
								</div>
							)}

							{results.documents.length > 0 && (
								<div className="space-y-1">
									<p className="px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-widest text-muted-foreground/70">
										Vault Documents
									</p>
									{results.documents.map((doc) => {
										const itemIdx = runningIndex++;
										const isActive = itemIdx === activeIndex;
										const isStarting = startingDocId === doc.id;
										return (
											<div
												key={`doc-${doc.id}`}
												onMouseEnter={() => setActiveIndex(itemIdx)}
												className={cn(
													'flex items-center justify-between gap-2 rounded-xl px-3 py-2 transition-colors',
													isActive ? 'bg-accent' : 'hover:bg-accent/60',
												)}
											>
												<button
													type="button"
													onClick={() => openDocumentInVault(doc.file_name)}
													className="flex min-w-0 flex-1 items-center gap-2.5 text-left cursor-pointer"
												>
													<FileText className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
													<div className="min-w-0 flex-1">
														<p className="truncate text-[13px] font-medium text-foreground">
															{doc.file_name}
														</p>
														<p className="truncate text-[11px] text-muted-foreground">
															{getDocumentFormatLabel(doc.file_name)}
															{doc.department_name
																? ` · ${doc.department_name}`
																: ''}
														</p>
													</div>
												</button>

												<button
													type="button"
													disabled={isStarting}
													onClick={() => void askDocumentInChat(doc)}
													className="inline-flex h-7 shrink-0 items-center gap-1 rounded-lg border border-border/70 bg-background px-2 text-[11px] font-medium text-foreground hover:border-primary/40 hover:text-primary cursor-pointer disabled:opacity-50"
												>
													{isStarting ? (
														<Loader2 className="h-3 w-3 animate-spin" />
													) : (
														<MessageSquarePlus className="h-3 w-3" />
													)}
													<span>Ask</span>
												</button>
											</div>
										);
									})}
								</div>
							)}
						</>
					)}
				</div>
			</DialogContent>
		</Dialog>
	);
}
