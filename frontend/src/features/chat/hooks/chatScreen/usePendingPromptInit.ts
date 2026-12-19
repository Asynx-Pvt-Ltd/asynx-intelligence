import { useEffect } from 'react';
import { startThreadStream } from '@/src/features/chat/lib/threadStreamManager';
import type { ChatModel } from '@/src/features/chat/types/chatModels';
import { selectScopedFiles } from '@/src/features/documents/lib/documentUtils';
import { useOrgAiAvailability } from '@/src/hooks/useOrgAiAvailability';
import { useChatStore } from '@/src/stores/chat/chatStore';
import { useUploadStore } from '@/src/stores/document/uploadStore';

interface UsePendingPromptInitProps {
	chatId: string;
	isHydrating: boolean;
	selectedModel: ChatModel;
}

/**
 * Fallback dispatcher for any legacy `pendingPrompt` queued in `useChatStore`.
 * Delegates to the idempotent `startThreadStream` manager so StrictMode remounts
 * cannot cancel or double-fire the stream.
 */
export const usePendingPromptInit = ({
	chatId,
	isHydrating,
	selectedModel,
}: UsePendingPromptInitProps) => {
	const pendingPrompt = useChatStore((state) => state.pendingPrompt);
	const clearPendingPrompt = useChatStore((state) => state.clearPendingPrompt);
	const { isLoaded, isModelAvailable, firstAvailableModel } =
		useOrgAiAvailability();

	useEffect(() => {
		if (!pendingPrompt || isHydrating || !isLoaded) return;

		clearPendingPrompt();
		const scopedFiles = selectScopedFiles(
			useUploadStore.getState().files,
			chatId,
		);
		const effectiveModel = isModelAvailable(selectedModel)
			? selectedModel
			: firstAvailableModel;

		void startThreadStream({
			chatId,
			prompt: pendingPrompt,
			files: scopedFiles,
			model: effectiveModel,
		});
	}, [
		chatId,
		pendingPrompt,
		isHydrating,
		isLoaded,
		clearPendingPrompt,
		selectedModel,
		isModelAvailable,
		firstAvailableModel,
	]);
};
