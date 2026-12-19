import { API_ENDPOINTS } from '@/src/constants/api.constants';
import type {
	ChatSource,
	Message,
} from '@/src/features/chat/types/chatTypes';
import type { AttachedFile } from '@/src/features/documents/types/documentTypes';
import { toApiError } from '@/src/lib/apiError';
import type { Conversation, HistoryMessage } from '../types/chatHistory';

const API_BASE = API_ENDPOINTS.NEXT_URL;

async function parseErrorResponse(res: Response, fallback: string): Promise<Error> {
	const raw = await res.text().catch(() => '');
	let payload: unknown = null;
	if (raw.trim()) {
		try {
			payload = JSON.parse(raw) as unknown;
		} catch {
			payload = raw.trim();
		}
	}
	return toApiError(
		res.status,
		payload,
		fallback,
		res.headers.get('retry-after'),
	);
}

/** Fetches all non-draft conversations for the active tenant. */
export async function getConversations(): Promise<Conversation[]> {
	const url = `${API_BASE}${API_ENDPOINTS.CHAT.HISTORY}`;

	const res = await fetch(url, {
		method: 'GET',
		cache: 'no-store',
	});

	if (!res.ok) {
		throw await parseErrorResponse(res, 'Failed to fetch conversations');
	}

	return res.json();
}

/** Fetches a single conversation and its persisted message history. */
export async function getConversation(
	conversationId: string,
): Promise<Conversation> {
	const encodedId = encodeURIComponent(conversationId);
	const res = await fetch(
		`${API_BASE}${API_ENDPOINTS.CHAT.HISTORY}/${encodedId}`,
		{
			method: 'GET',
			cache: 'no-store',
		},
	);

	if (!res.ok) {
		throw await parseErrorResponse(res, 'Failed to fetch conversation');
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
		throw await parseErrorResponse(res, 'Failed to create conversation');
	}

	return res.json();
}

/** Updates conversation metadata such as title or draft status. */
export async function updateConversation(
	conversationId: string,
	payload: {
		title?: string;
		is_draft?: boolean;
	},
) {
	const encodedId = encodeURIComponent(conversationId);
	const res = await fetch(
		`${API_BASE}${API_ENDPOINTS.CHAT.HISTORY}/${encodedId}`,
		{
			method: 'PATCH',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(payload),
		},
	);

	if (!res.ok) {
		throw await parseErrorResponse(res, 'Failed to update conversation');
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
		sources?: ChatSource[];
		model_name?: string;
		reasoning_content?: string;
		usage?: {
			input_tokens?: number | null;
			output_tokens?: number | null;
			total_tokens?: number | null;
		} | null;
	},
): Promise<HistoryMessage> {
	const encodedId = encodeURIComponent(conversationId);
	const res = await fetch(
		`${API_BASE}${API_ENDPOINTS.CHAT.HISTORY}/${encodedId}/messages`,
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
		throw await parseErrorResponse(res, 'Failed to save message');
	}

	return res.json() as Promise<HistoryMessage>;
}

/** Updates a persisted user message's content and removes all trailing turns after it. */
export async function editConversationMessage(
	conversationId: string,
	messageId: string,
	content: string,
): Promise<HistoryMessage> {
	const encodedConversationId = encodeURIComponent(conversationId);
	const encodedMessageId = encodeURIComponent(messageId);
	const res = await fetch(
		`${API_BASE}${API_ENDPOINTS.CHAT.HISTORY}/${encodedConversationId}${API_ENDPOINTS.CHAT.MESSAGES}/${encodedMessageId}`,
		{
			method: 'PUT',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ content }),
			cache: 'no-store',
		},
	);

	if (!res.ok) {
		throw await parseErrorResponse(res, 'Failed to edit message');
	}

	return res.json() as Promise<HistoryMessage>;
}

/** Deletes a persisted message (when `inclusive` is true) and all trailing turns after it. */
export async function deleteConversationMessagesFrom(
	conversationId: string,
	messageId: string,
	inclusive = true,
): Promise<{ deleted?: number }> {
	const encodedConversationId = encodeURIComponent(conversationId);
	const encodedMessageId = encodeURIComponent(messageId);
	const res = await fetch(
		`${API_BASE}${API_ENDPOINTS.CHAT.HISTORY}/${encodedConversationId}${API_ENDPOINTS.CHAT.MESSAGES}/${encodedMessageId}?inclusive=${inclusive ? 'true' : 'false'}`,
		{
			method: 'DELETE',
			cache: 'no-store',
		},
	);

	if (!res.ok) {
		throw await parseErrorResponse(res, 'Failed to delete trailing messages');
	}

	return res.json() as Promise<{ deleted?: number }>;
}

/** Permanently deletes a conversation and its associated records. */
export async function deleteConversation(conversationId: string) {
	const encodedId = encodeURIComponent(conversationId);
	const res = await fetch(
		`${API_BASE}${API_ENDPOINTS.CHAT.HISTORY}/${encodedId}`,
		{
			method: 'DELETE',
			cache: 'no-store',
		},
	);

	if (!res.ok) {
		throw await parseErrorResponse(res, 'Failed to delete conversation');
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
	const encodedId = encodeURIComponent(conversationId);
	const res = await fetch(
		`${API_BASE}${API_ENDPOINTS.CHAT.HISTORY}/${encodedId}${API_ENDPOINTS.CHAT.MESSAGES}`,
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
		throw await parseErrorResponse(res, 'Failed to delete uploaded file');
	}

	return res.json();
}

/** Maps backend `HistoryMessage` records into UI-ready `Message` objects. */
export function mapHistoryToUiMessages(messages: HistoryMessage[]): Message[] {
	return messages.map((message) => {
		const withSources = message as HistoryMessage & { sources?: ChatSource[] };
		return {
			id: message.id,
			role: message.role,
			content: message.content,
			attached_files: message.attached_files,
			sources: Array.isArray(withSources.sources)
				? withSources.sources
				: undefined,
			reasoning_content: message.reasoning_content ?? undefined,
			model_name: message.model_name ?? undefined,
			usage: message.usage ?? undefined,
		};
	});
}
