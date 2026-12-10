import { API_ENDPOINTS } from '@/src/constants/api.constants';
import type {
	ChatRequest,
	StreamResult,
	StreamTokenChunk,
} from '@/src/features/chat/types/chatTypes';

/**
 * Streams an SSE chat completion response, invoking `onChunk` for incremental
 * answer tokens and reasoning deltas until completion or cancellation.
 */
export async function streamChatResponse(
	payload: ChatRequest,
	onChunk?: (chunk: { token?: string; reasoning?: string }) => void,
	signal?: AbortSignal,
): Promise<StreamResult> {
	const response = await fetch(
		`${API_ENDPOINTS.NEXT_URL}${API_ENDPOINTS.CHAT.STREAM}`,
		{
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
			},
			body: JSON.stringify(payload),
			signal,
		},
	);

	if (!response.ok) {
		const errorText = await response.text();
		throw new Error(errorText || 'Failed to stream chat response');
	}

	if (!response.body) {
		throw new Error('No response body');
	}

	const reader = response.body.getReader();
	const decoder = new TextDecoder();
	let buffer = '';

	let fullContent = '';
	let fullReasoning = '';

	try {
		while (true) {
			const { done, value } = await reader.read();
			if (done) break;

			buffer += decoder.decode(value, { stream: true });

			const events = buffer.split('\n\n');
			buffer = events.pop() ?? '';

			for (const event of events) {
				const lines = event.split('\n');

				for (const line of lines) {
					const trimmed = line.trim();

					if (!trimmed.startsWith('data:')) continue;

					const data = trimmed.slice(5).trim();

					if (data === '[DONE]') {
						return { fullContent, fullReasoning, aborted: false };
					}

					const parsed = JSON.parse(data) as StreamTokenChunk;

					if (parsed.token) {
						fullContent += parsed.token;
						onChunk?.({ token: parsed.token });
					}
					if (parsed.reasoning) {
						fullReasoning += parsed.reasoning;
						onChunk?.({ reasoning: parsed.reasoning });
					}
				}
			}
		}
	} catch (error) {
		if (
			signal?.aborted ||
			(error instanceof DOMException && error.name === 'AbortError')
		) {
			return { fullContent, fullReasoning, aborted: true };
		}
		throw error;
	} finally {
		reader.releaseLock();
	}

	return { fullContent, fullReasoning, aborted: signal?.aborted ?? false };
}
