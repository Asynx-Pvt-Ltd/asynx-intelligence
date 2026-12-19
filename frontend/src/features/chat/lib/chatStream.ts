import { API_ENDPOINTS } from '@/src/constants/api.constants';
import type {
	ChatRequest,
	ChatSource,
	StreamResult,
	StreamTokenChunk,
} from '@/src/features/chat/types/chatTypes';
import {
	QuotaExceededError,
	extractErrorMessageAndCode,
	toApiError,
} from '@/src/lib/apiError';

export { QuotaExceededError } from '@/src/lib/apiError';

const DEFAULT_STREAM_ERROR =
	'The model provider did not return a complete response.';
const SANDBOX_FALLBACK_ERROR =
	'Managed evaluation sandbox limit reached. Switch models (e.g., Claude Sonnet 4.5) or configure your organization API keys in Settings.';

function parseRawPayload(raw: unknown): unknown {
	if (typeof raw !== 'string') return raw;
	const trimmed = raw.trim();
	if (!trimmed) return '';
	try {
		return JSON.parse(trimmed) as unknown;
	} catch {
		return trimmed;
	}
}

function buildHttpStreamError(
	rawText: string,
	status: number,
	retryAfterHeader: string | null,
): Error {
	const payload = parseRawPayload(rawText);
	const apiErr = toApiError(
		status,
		payload,
		DEFAULT_STREAM_ERROR,
		retryAfterHeader,
	);

	if (
		apiErr instanceof QuotaExceededError &&
		apiErr.code?.startsWith('SANDBOX_') &&
		!apiErr.message.trim()
	) {
		return new QuotaExceededError(SANDBOX_FALLBACK_ERROR, {
			status: apiErr.status,
			code: apiErr.code,
			limit: apiErr.limit,
			retryAfter: apiErr.retryAfter,
		});
	}

	return apiErr;
}

function buildSseFrameError(rawError: unknown): Error {
	const payload = parseRawPayload(rawError);
	const { message, code, limit, retryAfter } = extractErrorMessageAndCode(
		payload,
		DEFAULT_STREAM_ERROR,
	);

	if (code && (code.startsWith('SANDBOX_') || code.startsWith('QUOTA_'))) {
		const fallback = code.startsWith('SANDBOX_')
			? SANDBOX_FALLBACK_ERROR
			: 'Organization quota limit reached.';
		return new QuotaExceededError(message || fallback, {
			status: 429,
			code,
			limit,
			retryAfter,
		});
	}

	return new Error(message || DEFAULT_STREAM_ERROR);
}

/**
 * Streams an SSE chat completion response, invoking `onChunk` for incremental
 * answer tokens, reasoning deltas, and retrieved source citations until completion or cancellation.
 */
export async function streamChatResponse(
	payload: ChatRequest,
	onChunk?: (chunk: {
		token?: string;
		reasoning?: string;
		sources?: ChatSource[];
	}) => void,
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
		const errorText = await response.text().catch(() => '');
		throw buildHttpStreamError(
			errorText,
			response.status,
			response.headers.get('retry-after'),
		);
	}

	if (!response.body) {
		throw new Error('No response body');
	}

	const reader = response.body.getReader();
	const decoder = new TextDecoder();
	let buffer = '';

	let fullContent = '';
	let fullReasoning = '';
	let fullSources: ChatSource[] | undefined;

	try {
		while (true) {
			const { done, value } = await reader.read();
			if (done) break;

			buffer += decoder.decode(value, { stream: true });

			const events = buffer.split(/\r?\n\r?\n/);
			buffer = events.pop() ?? '';

			for (const event of events) {
				const lines = event.split(/\r?\n/);

				for (const line of lines) {
					const trimmed = line.trim();

					if (!trimmed.startsWith('data:')) continue;

					const data = trimmed.slice(5).trim();

					if (data === '[DONE]') {
						return {
							fullContent,
							fullReasoning,
							sources: fullSources,
							aborted: false,
						};
					}

					let parsed: StreamTokenChunk;
					try {
						parsed = JSON.parse(data) as StreamTokenChunk;
					} catch {
						throw new Error(
							'Received malformed response chunk from the model stream.',
						);
					}

					if (parsed.error) {
						throw buildSseFrameError(parsed.error);
					}
					if (Array.isArray(parsed.sources) && parsed.sources.length > 0) {
						fullSources = parsed.sources;
						onChunk?.({ sources: parsed.sources });
					}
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
			return {
				fullContent,
				fullReasoning,
				sources: fullSources,
				aborted: true,
			};
		}
		throw error;
	} finally {
		reader.releaseLock();
	}

	return {
		fullContent,
		fullReasoning,
		sources: fullSources,
		aborted: signal?.aborted ?? false,
	};
}
