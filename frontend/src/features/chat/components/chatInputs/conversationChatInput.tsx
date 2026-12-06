'use client';

import { type Dispatch, type SetStateAction, useState } from 'react';
import { useDocumentUpload } from '@/src/features/documents/hooks/useDocumentUpload';
import ChatInput from './chatInput';
import type { ChatSubmitPayload } from '../../types/chatTypes';
import type { ChatModel } from '../../types/chatModels';

interface ConversationChatInputProps {
	onSendMessage: (payload: ChatSubmitPayload) => Promise<void>;
	disabled?: boolean;
	conversationId: string;
	selectedModel: ChatModel;
	onModelChange:
		| Dispatch<SetStateAction<ChatModel>>
		| ((nextModel: ChatModel) => void);
}

const ConversationChatInput = ({
	onSendMessage,
	disabled = false,
	conversationId,
	selectedModel,
	onModelChange,
}: ConversationChatInputProps) => {
	const [isSubmitting, setIsSubmitting] = useState(false);
	const { uploadFiles } = useDocumentUpload();

	const handleSubmit = async ({ prompt, files, model }: ChatSubmitPayload) => {
		try {
			setIsSubmitting(true);
			await onSendMessage({ prompt, files, model });
		} catch (error) {
			console.error('Failed to send message:', error);
			throw error;
		} finally {
			setIsSubmitting(false);
		}
	};

	const handleChatSubmit = async ({
		prompt,
		files,
		model,
	}: ChatSubmitPayload) => {
		await handleSubmit({ prompt, files, model });
	};

	const handleFilesSelected = (selectedFiles: File[]) => {
		void uploadFiles({
			files: selectedFiles,
			scopeKey: conversationId,
			conversationId,
			parserStrategy: 'speed',
		});
	};

	return (
		<ChatInput
			onSubmit={handleChatSubmit}
			onFilesSelected={handleFilesSelected}
			selectedModel={selectedModel}
			onModelChange={onModelChange}
			scopeKey={conversationId}
			isSubmitting={isSubmitting}
			disabled={disabled}
			placeholder="Ask a follow-up"
			className="rounded-md"
		/>
	);
};

export default ConversationChatInput;
