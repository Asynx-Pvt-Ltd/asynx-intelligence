export const CHAT_MODELS = [
	{
		provider: 'OPENAI',
		options: [
			{
				label: 'GPT-5 Mini',
				value: 'gpt-5-mini',
				description: 'Fast synthesis, triage & everyday drafting',
			},
			{
				label: 'GPT-5.1',
				value: 'gpt-5.1',
				description: 'Deep analytical reasoning & complex problem-solving',
			},
		],
	},
	{
		provider: 'ANTHROPIC',
		options: [
			{
				label: 'Claude Sonnet 4.5',
				value: 'claude-sonnet-4-5',
				description: 'Nuanced long-form writing, code & document analysis',
			},
		],
	},
	{
		provider: 'PRIVATE',
		options: [
			{
				label: 'Private Local LLM',
				value: 'private:default',
				description: 'Self-hosted model via Ollama, LM Studio, or MLX on local hardware',
			},
		],
	},
] as const;

export type ChatModelGroup = (typeof CHAT_MODELS)[number];
export type ChatModelOption = ChatModelGroup['options'][number];
export type ChatModelId = ChatModelOption['value'];
export type ChatModelProvider = ChatModelGroup['provider'];

export const DEFAULT_CHAT_MODEL: ChatModelId = 'gpt-5-mini';

export const FLAT_CHAT_MODELS = CHAT_MODELS.flatMap((group) =>
	group.options.map((option) => ({
		provider: group.provider,
		...option,
	})),
);

/**
 * Returns metadata for a chat model ID, falling back to the default model.
 */
export function getChatModelMeta(modelId?: string | null) {
	return (
		FLAT_CHAT_MODELS.find((m) => m.value === modelId) ?? FLAT_CHAT_MODELS[0]
	);
}
