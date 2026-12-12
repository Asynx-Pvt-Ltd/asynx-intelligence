'use client';

import Logo from '@/src/components/ui/logo';
import {
	createConversation,
	updateConversation,
} from '@/src/features/chat/lib/chatHistory';
import { startThreadStream } from '@/src/features/chat/lib/threadStreamManager';
import { useDocumentUpload } from '@/src/features/documents/hooks/useDocumentUpload';
import { MAX_PDF_LABEL } from '@/src/features/documents/lib/documentUtils';
import { useDefaultModelPreference } from '@/src/hooks/useDefaultModelPreference';
import { cn } from '@/src/lib/utils';
import { useChatStore } from '@/src/stores/chat/chatStore';
import { useUploadStore } from '@/src/stores/document/uploadStore';
import { useAuth } from '@clerk/nextjs';
import {
	Briefcase,
	FileCheck2,
	FileSpreadsheet,
	Layers,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import type { ChatSubmitPayload } from '@/src/features/chat/types/chatTypes';
import ChatInput, { type ChatInputPromptSeed } from './chatInput';

const STARTER_SCOPE = 'starter';

const SUGGESTED_PROMPTS = [
	{
		icon: FileCheck2,
		label: 'Contract & Policy Risk Review',
		description:
			'Extract obligations, SLA gaps, and liability clauses from an attached PDF.',
		prompt:
			'Review the attached document and extract key obligations, termination or liability risks, missing SLA definitions, and items requiring legal or executive sign-off.',
	},
	{
		icon: Briefcase,
		label: 'Executive Brief Synthesis',
		description:
			'Distill dense reports into board-ready takeaways and action items.',
		prompt:
			'Synthesize the attached report into an executive brief: 1) Core thesis, 2) Key quantitative findings, 3) Strategic risks, and 4) Recommended next steps by owner.',
	},
	{
		icon: Layers,
		label: 'Technical Architecture Review',
		description:
			'Evaluate system trade-offs, failure modes, and tenant boundaries.',
		prompt:
			'Analyze the proposed architecture below or in the attached specification. Identify single points of failure, latency bottlenecks, tenant-isolation risks, and concrete mitigation steps.',
	},
	{
		icon: FileSpreadsheet,
		label: 'RFP & Proposal Structuring',
		description:
			'Draft structured enterprise responses grounded in technical requirements.',
		prompt:
			'Using the attached requirements document, draft a structured technical proposal outline covering scope, integration architecture, delivery phases, and key assumptions.',
	},
];

const StarterChatInput = () => {
	const router = useRouter();
	const { orgId } = useAuth();
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [submitError, setSubmitError] = useState<string | null>(null);
	const draftConversationPromiseRef = useRef<Promise<string> | null>(null);
	const [promptSeed, setPromptSeed] = useState<ChatInputPromptSeed>({
		text: '',
		version: 0,
	});
	const {
		defaultModel: selectedModel,
		setDefaultModel: setSelectedModel,
	} = useDefaultModelPreference();
	const { uploadFiles } = useDocumentUpload();

	const reconcileScope = useUploadStore((s) => s.reconcileScope);
	const clearScope = useUploadStore((s) => s.clearScope);
	const bumpConversationsDirty = useChatStore(
		(state) => state.bumpConversationsDirty,
	);

	useEffect(() => {
		draftConversationPromiseRef.current = null;
		clearScope(STARTER_SCOPE);
		setSubmitError(null);
	}, [orgId, clearScope]);

	const handleFilesSelected = (selectedFiles: File[]) => {
		setSubmitError(null);
		void uploadFiles({
			files: selectedFiles,
			scopeKey: STARTER_SCOPE,
			parserStrategy: 'speed',
			onError: (msg) => setSubmitError(msg),
			ensureConversationId: async () => {
				if (!draftConversationPromiseRef.current) {
					draftConversationPromiseRef.current = createConversation({
						title: 'Draft conversation',
						is_draft: true,
					}).then((conversation) => conversation.id);
				}
				try {
					return await draftConversationPromiseRef.current;
				} catch (err) {
					draftConversationPromiseRef.current = null;
					throw err;
				}
			},
		});
	};

	const handleCreateConversation = async ({
		prompt,
		files,
	}: ChatSubmitPayload) => {
		setSubmitError(null);
		setIsSubmitting(true);
		try {
			const uploadedFiles = files.filter(
				(f) => f.status === 'uploaded' && f.conversationId,
			);
			let conversationId: string;

			if (uploadedFiles.length > 0) {
				conversationId = uploadedFiles[0].conversationId!;
				await updateConversation(conversationId, {
					title: prompt.slice(0, 60),
					is_draft: false,
				});
				reconcileScope(STARTER_SCOPE, conversationId);
			} else {
				const conversation = await createConversation({
					title: prompt.slice(0, 60),
					is_draft: false,
				});
				conversationId = conversation.id;
			}

			draftConversationPromiseRef.current = null;
			bumpConversationsDirty();
			void startThreadStream({
				chatId: conversationId,
				prompt,
				files: useUploadStore.getState().files,
				model: selectedModel,
			});
			router.push(`/chat/${conversationId}?model=${selectedModel}`);
		} catch (err) {
			setSubmitError(
				err instanceof Error
					? err.message
					: 'Unable to start conversation. Please try again.',
			);
			throw err;
		} finally {
			setIsSubmitting(false);
		}
	};

	return (
		<div className="mx-auto flex w-full max-w-[680px] flex-col gap-8 px-2 sm:px-4">
			{/* Hero */}
			<div className="flex flex-col items-center gap-4 text-center animate-fade-up">
				<div className="flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-card shadow-xs text-primary">
					<Logo className="w-5 h-5" />
				</div>

				<div className="space-y-2">
					<h1 className="font-heading text-3xl sm:text-[34px] font-normal tracking-tight text-foreground leading-tight">
						What are we analyzing today?
					</h1>
					<p className="text-[14px] text-muted-foreground max-w-md mx-auto leading-relaxed">
						Synthesize dense PDFs, inspect step-by-step reasoning, or compare
						frontier models across your organization&apos;s workspace.
					</p>
				</div>
			</div>

			{/* Composer + capability caption */}
			<div
				className="w-full space-y-2.5 animate-fade-up"
				style={{ animationDelay: '50ms' }}
			>
				<ChatInput
					onSubmit={handleCreateConversation}
					onFilesSelected={handleFilesSelected}
					selectedModel={selectedModel}
					onModelChange={setSelectedModel}
					scopeKey={STARTER_SCOPE}
					isSubmitting={isSubmitting}
					placeholder={`Ask a question, paste context, or attach a PDF (up to ${MAX_PDF_LABEL})…`}
					promptSeed={promptSeed}
				/>
				{submitError && (
					<p
						role="alert"
						className="text-center text-[12px] font-medium text-destructive"
					>
						{submitError}
					</p>
				)}
				<p className="text-center text-[11.5px] text-muted-foreground/80">
					PDFs up to {MAX_PDF_LABEL} · Organization-scoped RAG · Multi-model streaming
				</p>
			</div>

			{/* 2x2 B2B Starter Cards */}
			<div
				className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 animate-fade-up"
				style={{ animationDelay: '100ms' }}
			>
				{SUGGESTED_PROMPTS.map((item) => {
					const Icon = item.icon;
					return (
						<button
							key={item.label}
							type="button"
							onClick={() =>
								setPromptSeed((prev) => ({
									text: item.prompt,
									version: prev.version + 1,
								}))
							}
							disabled={isSubmitting}
							className={cn(
								'group flex items-start gap-3.5 rounded-xl p-4 cursor-pointer text-left',
								'border border-border bg-card',
								'hover:border-primary-border hover:bg-card hover:shadow-sm',
								'transition-all duration-150',
								'disabled:pointer-events-none disabled:opacity-40',
							)}
						>
							<div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground group-hover:text-primary group-hover:border-primary-border transition-colors">
								<Icon className="h-4 w-4" />
							</div>
							<div className="min-w-0">
								<p className="text-[13px] font-semibold text-foreground leading-snug">
									{item.label}
								</p>
								<p className="mt-1 text-[12px] text-muted-foreground leading-relaxed">
									{item.description}
								</p>
							</div>
						</button>
					);
				})}
			</div>
		</div>
	);
};

export default StarterChatInput;
