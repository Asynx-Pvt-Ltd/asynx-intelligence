import { API_ENDPOINTS } from '@/src/constants/api.constants';
import type { Message } from '@/src/features/chat/types/chatTypes';
import type { Conversation, HistoryMessage } from '../types/chatHistory';
import type { AttachedFile } from '@/src/features/documents/types/documentTypes';

const API_BASE = API_ENDPOINTS.NEXT_URL;

async function readErrorMessage(res: Response, fallback: string): Promise<string> {
	try {
		const data = (await res.json()) as { error?: string; detail?: string };
		return data.error || data.detail || fallback;
	} catch {
		return fallback;
	}
}

/** Fetches all non-draft conversations for the active tenant. */
export async function getConversations(): Promise<Conversation[]> {
	const url = `${API_BASE}${API_ENDPOINTS.CHAT.HISTORY}`;

	const res = await fetch(url, {
		method: 'GET',
		cache: 'no-store',
	});

	if (!res.ok) {
		throw new Error(await readErrorMessage(res, 'Failed to fetch conversations'));
	}

	return res.json();
}

/** Fetches a single conversation and its persisted message history. */
export async function getConversation(
	conversationId: string,
): Promise<Conversation> {
	const res = await fetch(
		`${API_BASE}${API_ENDPOINTS.CHAT.HISTORY}/${conversationId}`,
		{
			method: 'GET',
			cache: 'no-store',
		},
	);

	if (!res.ok) {
		throw new Error('Failed to fetch conversation');
	}

	return res.json();
}

/** Creates a new conversation (optionally marked as a draft for pending PDF uploads). */
export async function createConversation(payload: {
	title: string;
	is_draft?: boolean;
}) {
	const res = await fetch(`${API_BASE}${API_ENDPOINTS.CHAT.HISTORY}`, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify(payload ?? {}),
	});

	if (!res.ok) {
		throw new Error(await readErrorMessage(res, 'Failed to create conversation'));
	}

	return res.json();
}

/** Updates conversation metadata such as title, draft status, or linked vector index. */
export async function updateConversation(
	conversationId: string,
	payload: {
		title?: string;
		is_draft?: boolean;
		vector_index?: string;
		document_ids?: string[];
	},
) {
	const res = await fetch(
		`${API_BASE}${API_ENDPOINTS.CHAT.HISTORY}/${conversationId}`,
		{
			method: 'PATCH',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(payload),
		},
	);

	if (!res.ok) {
		throw new Error('Failed to update conversation');
	}

	return res.json();
}

/** Appends a user or assistant message to a persisted conversation. */
export async function addConversationMessage(
	conversationId: string,
	payload: {
		role: 'user' | 'assistant' | 'system';
		content: string;
		attached_files?: AttachedFile[];
		model_name?: string;
		reasoning_content?: string;
		usage?: {
			input_tokens?: number | null;
			output_tokens?: number | null;
			total_tokens?: number | null;
		} | null;
	},
) {
	const res = await fetch(
		`${API_BASE}${API_ENDPOINTS.CHAT.HISTORY}/${conversationId}/messages`,
		{
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({
				conversation_id: conversationId,
				...payload,
			}),
		},
	);

	if (!res.ok) {
		throw new Error(await readErrorMessage(res, 'Failed to save message'));
	}

	return res.json();
}

/** Permanently deletes a conversation and its associated records. */
export async function deleteConversation(conversationId: string) {
	const res = await fetch(
		`${API_BASE}${API_ENDPOINTS.CHAT.HISTORY}/${conversationId}`,
		{
			method: 'DELETE',
			cache: 'no-store',
		},
	);

	if (!res.ok) {
		throw new Error('Failed to delete conversation');
	}

	return res.json();
}

/** Removes an attached file reference from a persisted conversation message. */
export async function deleteAttachedFileFromMessage({
	conversationId,
	messageId,
	fileId,
}: {
	conversationId: string;
	messageId: string;
	fileId: string;
}) {
	const res = await fetch(
		`${API_BASE}${API_ENDPOINTS.CHAT.HISTORY}/${conversationId}${API_ENDPOINTS.CHAT.MESSAGES}`,
		{
			method: 'PATCH',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({
				message_id: messageId,
				file_id: fileId,
			}),
			cache: 'no-store',
		},
	);

	if (!res.ok) {
		throw new Error('Failed to delete uploaded file');
	}

	return res.json();
}

/** Maps backend `HistoryMessage` records into UI-ready `Message` objects. */
export function mapHistoryToUiMessages(messages: HistoryMessage[]): Message[] {
	return messages.map((message) => ({
		id: message.id,
		role: message.role,
		content: message.content,
		attached_files: message.attached_files,
		reasoning_content: message.reasoning_content ?? undefined,
		model_name: message.model_name ?? undefined,
		usage: message.usage ?? undefined,
	}));
}
