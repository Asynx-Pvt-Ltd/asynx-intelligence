export const API_ENDPOINTS = {
	NEXT_URL: '/api',
	SERVER_URL:
		process.env.AI_BACKEND_URL ?? process.env.NEXT_PUBLIC_API_URL ?? '',
	CHAT: {
		STREAM: '/chat/stream',
		HISTORY: '/chat/history',
		MESSAGES: '/messages',
	},

	RAG: {
		UPLOAD: '/rag/upload',
		DELETE: '/rag/delete',
	},

	ORG: {
		AI_CONFIG: '/org/ai-config',
		AI_CONFIG_TEST: '/org/ai-config/test',
		AI_CONFIG_MODELS: '/org/ai-config/models',
	},
} as const;
