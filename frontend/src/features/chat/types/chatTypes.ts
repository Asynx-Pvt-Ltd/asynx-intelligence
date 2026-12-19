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

export interface ChatSource {
	index: number;
	document_id: string;
	file_name: string;
	page_number?: number | null;
	department_name?: string | null;
	section_heading?: string | null;
	excerpt: string;
}

export interface ChatContextScope {
	departmentIds: string[];
	documentIds: string[];
	strictGrounding: boolean;
}

export interface Message {
	id: string;
	clientKey?: string;
	role: MessageRole;
	content: string;
	attached_files?: AttachedFile[];
	sources?: ChatSource[];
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
	department_ids?: string[];
	document_ids?: string[];
	strict_grounding?: boolean;
}

export interface ChatResponse {
	content: string;
	model_name: string;
	usage?: MessageUsage | null;
	reasoning_content?: string | null;
	sources?: ChatSource[];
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
	sources?: ChatSource[];
	error?: string | StreamErrorPayload;
}

export interface StreamResult {
	fullContent: string;
	fullReasoning: string;
	sources?: ChatSource[];
	aborted?: boolean;
}
