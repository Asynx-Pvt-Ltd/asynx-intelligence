import { useEffect } from 'react';
import { selectScopedFiles } from '@/src/features/documents/lib/documentUtils';
import { useChatStore } from '@/src/stores/chat/chatStore';
import { useUploadStore } from '@/src/stores/document/uploadStore';
import type { ChatSubmitPayload } from '../../types/chatTypes';
import type { ChatModel } from '../../types/chatModels';

interface UsePendingPromptInitProps {
	chatId: string;
	isHydrating: boolean;
	selectedModel: ChatModel;
	sendMessage: (payload: ChatSubmitPayload) => Promise<void>;
	initializedRef: React.MutableRefObject<boolean>;
}

/**
 * Dispatches any queued starter prompt once the target conversation finishes hydrating.
 */
export const usePendingPromptInit = ({
	chatId,
	isHydrating,
	selectedModel,
	sendMessage,
	initializedRef,
}: UsePendingPromptInitProps) => {
	const pendingPrompt = useChatStore((state) => state.pendingPrompt);
	const clearPendingPrompt = useChatStore((state) => state.clearPendingPrompt);
	const allFiles = useUploadStore((s) => s.files);

	useEffect(() => {
		if (initializedRef.current) return;
		if (!pendingPrompt || isHydrating) return;

		initializedRef.current = true;
		clearPendingPrompt();

		const scopedFiles = selectScopedFiles(allFiles, chatId);

		void sendMessage({
			prompt: pendingPrompt,
			files: scopedFiles,
			model: selectedModel,
		});
	}, [
		chatId,
		pendingPrompt,
		isHydrating,
		clearPendingPrompt,
		allFiles,
		selectedModel,
		sendMessage,
		initializedRef,
	]);
};
