'use client';

import Logo from '@/src/components/ui/logo';
import {
	createConversation,
	updateConversation,
} from '@/src/features/chat/lib/chatHistory';
import { cn } from '@/src/lib/utils';
import { useChatStore } from '@/src/stores/chat/chatStore';
import { useUploadStore } from '@/src/stores/document/uploadStore';
import { BarChart2, FileText, MessageSquare } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { uploadRagDocumentWithProgress } from '../../../documents/lib/ragClient';
import { ChatSubmitPayload } from '../../types/chatTypes';
import ChatInput from './chatInput';
import { ChatModel } from '../../types/chatModels';

const SUGGESTED_PROMPTS = [
	{
		icon: FileText,
		label: 'Summarize a document',
		description: 'Extract key points from any file',
		prompt: 'Summarize the key points from the document I uploaded',
	},
	{
		icon: BarChart2,
		label: 'Analyze data',
		description: 'Spot trends and patterns instantly',
		prompt: 'Analyze the trends and patterns in this dataset',
	},
	{
		icon: MessageSquare,
		label: 'Draft a response',
		description: 'Write professional communications',
		prompt: 'Help me draft a professional response to this email',
	},
];

const StarterChatInput = () => {
	const router = useRouter();
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [defaultPrompt, setDefaultPrompt] = useState('');
	const [selectedModel, setSelectedModel] = useState<ChatModel>('gpt-5-mini');
	const addFile = useUploadStore((s) => s.addFile);
	const updateFile = useUploadStore((s) => s.updateFile);
	const setPendingPrompt = useChatStore((state) => state.setPendingPrompt);
	const bumpConversationsDirty = useChatStore(
		(state) => state.bumpConversationsDirty,
	);

	const handleFilesSelected = async (selectedFiles: File[]) => {
		if (!selectedFiles.length) return;
		let conversationId: string | null = null;
		try {
			const conversation = await createConversation({
				title: 'Draft conversation',
				is_draft: true,
			});
			conversationId = conversation.id;
		} catch {
			return;
		}

		await Promise.all(
			selectedFiles.map(async (file) => {
				const tempId = crypto.randomUUID();
				addFile({
					id: tempId,
					file,
					progress: 0,
					status: 'uploading',
					fileId: '',
					fileName: '',
				});
				try {
					const response = await uploadRagDocumentWithProgress({
						file,
						conversation_id: conversationId!,
						chunk_size: 1000,
						chunk_overlap: 200,
						parser_strategy: 'speed',
						onProgress: (progress) =>
							updateFile(tempId, { progress, status: 'uploading' }),
					});
					updateFile(tempId, {
						progress: 100,
						status: 'uploaded',
						error: undefined,
						vectorIndex: response.vector_index,
						documentIds: response.document_ids,
						conversationId: response.conversation_id,
						fileId: response.file_id,
						fileName: response.file_name,
					});
				} catch (error) {
					updateFile(tempId, {
						progress: 0,
						status: 'error',
						error: error instanceof Error ? error.message : 'Upload failed',
					});
				}
			}),
		);
	};

	const handleCreateConversation = async ({
		prompt,
		files,
	}: ChatSubmitPayload) => {
		try {
			setIsSubmitting(true);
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
			} else {
				const conversation = await createConversation({
					title: prompt.slice(0, 60),
					is_draft: false,
				});
				conversationId = conversation.id;
			}

			bumpConversationsDirty();
			setPendingPrompt(prompt);
			router.push(`/chat/${conversationId}?model=${selectedModel}`);
		} catch {
			/* no-op */
		} finally {
			setIsSubmitting(false);
		}
	};

	return (
		<div className="mx-auto flex w-full max-w-2xl flex-col gap-10 px-4">
			{/* Hero */}
			<div className="flex flex-col items-center gap-5 text-center animate-fade-up pt-2">
				<div className="flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-card shadow-sm">
					<Logo imageStyles="w-6 h-6 object-contain" />
				</div>

				<div className="space-y-2">
					<h1 className="text-2xl font-semibold tracking-tight text-foreground">
						How can I help you today?
					</h1>
					<p className="text-sm text-muted-foreground max-w-sm leading-relaxed">
						Ask anything, analyze documents, or get instant answers from your knowledge base.
					</p>
				</div>
			</div>

			{/* Input */}
			<div className="w-full animate-fade-up" style={{ animationDelay: '50ms' }}>
				<ChatInput
					onSubmit={handleCreateConversation}
					onFilesSelected={handleFilesSelected}
					selectedModel={selectedModel}
					onModelChange={setSelectedModel}
					isSubmitting={isSubmitting}
					placeholder="Ask anything…"
					defaultValue={defaultPrompt}
				/>
			</div>

			{/* Suggestion cards */}
			<div
				className="grid grid-cols-1 gap-2 sm:grid-cols-3 animate-fade-up"
				style={{ animationDelay: '100ms' }}
			>
				{SUGGESTED_PROMPTS.map((item) => {
					const Icon = item.icon;
					return (
						<button
							key={item.label}
							onClick={() => setDefaultPrompt(item.prompt)}
							disabled={isSubmitting}
							className={cn(
								'flex flex-col items-start gap-2 rounded-lg p-4 cursor-pointer text-left',
								'border border-border bg-card',
								'hover:border-primary/30 hover:bg-primary-subtle',
								'transition-colors duration-150',
								'disabled:pointer-events-none disabled:opacity-40',
							)}
						>
							<div className="flex h-7 w-7 items-center justify-center rounded-md border border-border bg-background">
								<Icon className="h-3.5 w-3.5 text-muted-foreground" />
							</div>
							<div>
								<p className="text-[13px] font-medium text-foreground">
									{item.label}
								</p>
								<p className="mt-0.5 text-[12px] text-muted-foreground leading-relaxed">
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
