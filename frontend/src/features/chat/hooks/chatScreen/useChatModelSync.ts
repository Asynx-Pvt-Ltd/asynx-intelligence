import { DEFAULT_CHAT_MODEL } from '@/src/constants/chat/chatModels.constants';
import { useOrgAiAvailability } from '@/src/hooks/useOrgAiAvailability';
import { useParams } from '@/src/hooks/useParams';
import { isValidChatModelId } from '@/src/lib/modelPreferences';
import type { ReadonlyURLSearchParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import type { ChatModel } from '../../types/chatModels';

const MODEL_QUERY_KEY = 'model';

const getModelFromParams = (
	params: ReadonlyURLSearchParams,
	fallback?: ChatModel,
): ChatModel => {
	const value = params.get(MODEL_QUERY_KEY);
	if (isValidChatModelId(value)) {
		return value;
	}
	return fallback && isValidChatModelId(fallback)
		? fallback
		: DEFAULT_CHAT_MODEL;
};

interface UseChatModelSyncProps {
	model?: ChatModel;
}

/**
 * Synchronizes the active chat model state with the `?model=` URL search parameter.
 */
export const useChatModelSync = ({ model }: UseChatModelSyncProps) => {
	const { params, pathname, router } = useParams();
	const { isLoaded, isModelAvailable, firstAvailableModel } =
		useOrgAiAvailability();

	const [selectedModel, setSelectedModel] = useState<ChatModel>(() =>
		getModelFromParams(params, model),
	);

	const handleModelChange = useCallback(
		(nextModel: ChatModel) => {
			setSelectedModel(nextModel);

			const nextParams = new URLSearchParams(params.toString());
			nextParams.set(MODEL_QUERY_KEY, nextModel);

			router.replace(`${pathname}?${nextParams.toString()}`, { scroll: false });
		},
		[params, pathname, router],
	);

	useEffect(() => {
		const modelFromUrl = getModelFromParams(params, model);
		setSelectedModel((prev) => (prev === modelFromUrl ? prev : modelFromUrl));
	}, [params, model]);

	useEffect(() => {
		if (!isLoaded) return;
		if (!isModelAvailable(selectedModel)) {
			setSelectedModel(firstAvailableModel);
		}
	}, [isLoaded, selectedModel, isModelAvailable, firstAvailableModel]);

	return {
		selectedModel,
		handleModelChange,
	};
};
