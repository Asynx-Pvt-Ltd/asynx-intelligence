'use client';

import ContextScopePicker from '@/src/components/chat/ContextScopePicker';
import Logo from '@/src/components/ui/logo';
import {
	createConversation,
	updateConversation,
} from '@/src/features/chat/lib/chatHistory';
import { startThreadStream } from '@/src/features/chat/lib/threadStreamManager';
import { useDocumentUpload } from '@/src/features/documents/hooks/useDocumentUpload';
import {
	MAX_PDF_LABEL,
	selectScopedFiles,
} from '@/src/features/documents/lib/documentUtils';
import { useDefaultModelPreference } from '@/src/hooks/useDefaultModelPreference';
import { useOrgAiAvailability } from '@/src/hooks/useOrgAiAvailability';
import { cn } from '@/src/lib/utils';
import { useChatStore } from '@/src/stores/chat/chatStore';
import { useChatThreadStore } from '@/src/stores/chat/chatThreadStore';
import { useUploadStore } from '@/src/stores/document/uploadStore';
import { resolveOrgChatModel } from '@/src/stores/org/orgAiConfigStore';
import { useAuth } from '@clerk/nextjs';
import { motion } from 'framer-motion';
import {
	Briefcase,
	FileCheck2,
	FileSpreadsheet,
	Layers,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { ChatSubmitPayload } from '@/src/features/chat/types/chatTypes';
import ChatInput, { type ChatInputPromptSeed } from './chatInput';

const STARTER_SCOPE = 'starter';

const SUGGESTED_PROMPTS = [
	{
		icon: FileCheck2,
		label: 'Contract Risk',
		description: 'Liabilities, terms & SLA gaps',
		prompt:
			'Review the attached document and extract key obligations, termination or liability risks, missing SLA definitions, and items requiring legal or executive sign-off.',
	},
	{
		icon: Briefcase,
		label: 'Executive Brief',
		description: 'Thesis, metrics & next steps',
		prompt:
			'Synthesize the attached report into an executive brief: 1) Core thesis, 2) Key quantitative findings, 3) Strategic risks, and 4) Recommended next steps by owner.',
	},
	{
		icon: Layers,
		label: 'Architecture Audit',
		description: 'Bottlenecks & tenant boundaries',
		prompt:
			'Analyze the proposed architecture below or in the attached specification. Identify single points of failure, latency bottlenecks, tenant-isolation risks, and concrete mitigation steps.',
	},
	{
		icon: FileSpreadsheet,
		label: 'RFP Outline',
		description: 'Structured scope & proposal',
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
	const { isLoaded: isOrgLoaded, isSandbox } = useOrgAiAvailability();
	const { uploadFiles } = useDocumentUpload();

	const allFiles = useUploadStore((s) => s.files);
	const reconcileScope = useUploadStore((s) => s.reconcileScope);
	const clearScope = useUploadStore((s) => s.clearScope);
	const bumpConversationsDirty = useChatStore(
		(state) => state.bumpConversationsDirty,
	);

	const scopedStarterFiles = useMemo(
		() => selectScopedFiles(allFiles, STARTER_SCOPE),
		[allFiles],
	);

	const [prevOrgId, setPrevOrgId] = useState(orgId);
	if (prevOrgId !== orgId) {
		setPrevOrgId(orgId);
		setSubmitError(null);
	}

	useEffect(() => {
		draftConversationPromiseRef.current = null;
		clearScope(STARTER_SCOPE);
		useChatThreadStore.getState().clearContextScope(STARTER_SCOPE);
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

			const effectiveModel = await resolveOrgChatModel(orgId, selectedModel);
			if (effectiveModel !== selectedModel) {
				setSelectedModel(effectiveModel);
			}
			draftConversationPromiseRef.current = null;
			useChatThreadStore
				.getState()
				.moveContextScope(STARTER_SCOPE, conversationId);
			bumpConversationsDirty();
			void startThreadStream({
				chatId: conversationId,
				prompt,
				files: useUploadStore.getState().files,
				model: effectiveModel,
			});
			router.push(
				`/chat/${conversationId}?model=${encodeURIComponent(effectiveModel)}`,
			);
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
		<div className="mx-auto flex w-full max-w-[680px] flex-col gap-10 px-2 sm:px-4">
			{/* Unboxed Editorial Hero */}
			<motion.div
				initial={{ opacity: 0, y: 10 }}
				animate={{ opacity: 1, y: 0 }}
				transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
				className="flex flex-col items-center gap-3.5 text-center"
			>
				<div className="flex items-center justify-center text-primary">
					<Logo className="w-6 h-6" />
				</div>

				<h1 className="font-display text-3xl sm:text-[36px] font-semibold tracking-tight text-foreground leading-tight">
					What are we analyzing?
				</h1>
			</motion.div>

			{/* Composer + floating starter pills (zero cards) */}
			<motion.div
				initial={{ opacity: 0, y: 8 }}
				animate={{ opacity: 1, y: 0 }}
				transition={{ duration: 0.28, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
				className="w-full space-y-4"
			>
				<div className="relative" data-tour="tour-composer">
					<ChatInput
						onSubmit={handleCreateConversation}
						onFilesSelected={handleFilesSelected}
						selectedModel={selectedModel}
						onModelChange={setSelectedModel}
						scopeKey={STARTER_SCOPE}
						hideModelSelector
						isSubmitting={isSubmitting}
						placeholder={`Ask anything or attach a file (up to ${MAX_PDF_LABEL})…`}
						promptSeed={promptSeed}
					/>
					<div className="absolute left-12 bottom-2.5 z-10">
						<ContextScopePicker
							scopeKey={STARTER_SCOPE}
							disabled={isSubmitting}
						/>
					</div>
				</div>
				{submitError && (
					<p
						role="alert"
						className="text-center text-[12px] font-medium text-destructive"
					>
						{submitError}
					</p>
				)}

				<div className="flex flex-wrap items-center justify-center gap-2 pt-0.5">
					{SUGGESTED_PROMPTS.map((item, idx) => {
						const Icon = item.icon;
						return (
							<motion.button
								key={item.label}
								type="button"
								initial={{ opacity: 0, y: 6 }}
								animate={{ opacity: 1, y: 0 }}
								transition={{
									duration: 0.22,
									delay: 0.1 + idx * 0.035,
									ease: [0.22, 1, 0.36, 1],
								}}
								whileHover={{ y: -1.5 }}
								whileTap={{ scale: 0.97 }}
								onClick={() =>
									setPromptSeed((prev) => ({
										text: item.prompt,
										version: prev.version + 1,
									}))
								}
								disabled={isSubmitting}
								title={item.description}
								className={cn(
									'group inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 cursor-pointer',
									'border border-border/45 bg-transparent hover:bg-muted/60 hover:border-border/80',
									'text-[12px] font-medium text-muted-foreground hover:text-foreground',
									'transition-colors duration-150',
									'disabled:pointer-events-none disabled:opacity-40',
								)}
							>
								<Icon className="h-3.5 w-3.5 text-muted-foreground/70 group-hover:text-primary transition-colors" />
								<span>{item.label}</span>
							</motion.button>
						);
					})}
				</div>

				{isOrgLoaded && isSandbox && scopedStarterFiles.length > 0 && (
					<p
						role="status"
						className="flex items-center justify-center gap-1.5 text-center text-[11.5px] text-muted-foreground"
					>
						<span className="h-1.5 w-1.5 rounded-full bg-amber-500 shrink-0" />
						<span>Sandbox baseline · Avoid confidential PII</span>
					</p>
				)}
			</motion.div>
		</div>
	);
};

export default StarterChatInput;
