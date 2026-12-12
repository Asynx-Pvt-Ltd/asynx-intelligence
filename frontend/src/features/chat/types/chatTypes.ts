import type {
	AttachedFile,
	UploadingFile,
} from '@/src/features/documents/types/documentTypes';
import type { ChatModel } from './chatModels';

export type MessageRole = 'system' | 'user' | 'assistant';

export interface MessageUsage {
	input_tokens?: number | null;
	output_tokens?: number | null;
	total_tokens?: number | null;
}

export interface Message {
	id: string;
	clientKey?: string;
	role: MessageRole;
	content: string;
	attached_files?: AttachedFile[];
	reasoning_content?: string;
	reasoning_duration_ms?: number;
	model_name?: string;
	usage?: MessageUsage;
	error?: string;
	errorCode?: string;
}

export interface ChatRequest {
	messages: Message[];
	conversation_id: string;
	model_name?: string;
	vector_index?: string | null;
	k?: number;
	kwargs?: Record<string, unknown>;
}

export interface ChatResponse {
	content: string;
	model_name: string;
	usage?: MessageUsage | null;
	reasoning_content?: string | null;
}

export interface ChatSubmitPayload {
	prompt: string;
	files: UploadingFile[];
	model: ChatModel;
}

export interface StreamErrorPayload {
	code?: string;
	message?: string;
	limit?: number;
	retry_after?: number;
}

export interface StreamTokenChunk {
	token?: string;
	reasoning?: string;
	error?: string | StreamErrorPayload;
}

export interface StreamResult {
	fullContent: string;
	fullReasoning: string;
	aborted?: boolean;
}
