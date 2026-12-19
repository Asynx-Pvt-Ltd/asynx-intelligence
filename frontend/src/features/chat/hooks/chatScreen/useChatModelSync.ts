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
 * Synchronizes the active chat model state with the `?model=` URL search parameter
 * and reconciles unavailable/stale models to `firstAvailableModel` once org config loads.
 */
export const useChatModelSync = ({ model }: UseChatModelSyncProps) => {
	const { params, pathname, router } = useParams();
	const { isLoaded, isModelAvailable, firstAvailableModel } =
		useOrgAiAvailability();

	const modelFromUrl = getModelFromParams(params, model);
	const [selectedModel, setSelectedModel] = useState<ChatModel>(modelFromUrl);
	const [prevUrlModel, setPrevUrlModel] = useState<ChatModel>(modelFromUrl);

	if (prevUrlModel !== modelFromUrl) {
		setPrevUrlModel(modelFromUrl);
		setSelectedModel(modelFromUrl);
	}

	const needsReconcile =
		isLoaded && selectedModel === modelFromUrl && !isModelAvailable(selectedModel);
	const effectiveModel = needsReconcile ? firstAvailableModel : selectedModel;

	const replaceModelParam = useCallback(
		(nextModel: ChatModel) => {
			const nextParams = new URLSearchParams(params.toString());
			nextParams.set(MODEL_QUERY_KEY, nextModel);

			router.replace(`${pathname}?${nextParams.toString()}`, { scroll: false });
		},
		[params, pathname, router],
	);

	const handleModelChange = useCallback(
		(nextModel: ChatModel) => {
			setSelectedModel(nextModel);
			replaceModelParam(nextModel);
		},
		[replaceModelParam],
	);

	useEffect(() => {
		if (!needsReconcile) return;
		if (params.get(MODEL_QUERY_KEY) !== firstAvailableModel) {
			replaceModelParam(firstAvailableModel);
		}
	}, [needsReconcile, firstAvailableModel, params, replaceModelParam]);

	return {
		selectedModel: effectiveModel,
		handleModelChange,
	};
};
