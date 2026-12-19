export interface ParsedApiError {
	message: string;
	code?: string;
	limit?: number;
	retryAfter?: number;
}

export interface QuotaExceededErrorOptions {
	status?: number;
	code?: string;
	retryAfter?: number;
	limit?: number;
}

/**
 * Typed error representing HTTP 429 or Sandbox/Quota limit exhaustion.
 */
export class QuotaExceededError extends Error {
	readonly status: number;
	readonly code?: string;
	readonly retryAfter?: number;
	readonly limit?: number;

	constructor(message: string, options: QuotaExceededErrorOptions = {}) {
		super(message);
		this.name = 'QuotaExceededError';
		this.status = options.status ?? 429;
		this.code = options.code;
		this.retryAfter = options.retryAfter;
		this.limit = options.limit;
		Object.setPrototypeOf(this, new.target.prototype);
	}
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readOptionalString(value: unknown): string | undefined {
	if (typeof value !== 'string') {
		return undefined;
	}
	const trimmed = value.trim();
	return trimmed.length > 0 ? trimmed : undefined;
}

function readOptionalNumber(value: unknown): number | undefined {
	if (typeof value === 'number' && Number.isFinite(value)) {
		return value;
	}
	if (typeof value === 'string' && value.trim().length > 0) {
		const parsed = Number(value);
		if (Number.isFinite(parsed)) {
			return parsed;
		}
	}
	return undefined;
}

function formatValidationDetail(detail: unknown[]): string | undefined {
	if (detail.length === 0) {
		return undefined;
	}
	const first = detail[0];
	if (typeof first === 'string') {
		return readOptionalString(first);
	}
	if (!isPlainRecord(first)) {
		return undefined;
	}

	const msg = readOptionalString(first.msg);
	if (!msg) {
		return undefined;
	}

	const locParts = Array.isArray(first.loc)
		? first.loc
				.filter(
					(part): part is string | number =>
						typeof part === 'string' || typeof part === 'number',
				)
				.map(String)
		: [];

	return locParts.length > 0 ? `${locParts.join('.')}: ${msg}` : msg;
}

const NOT_FOUND_ERROR_MESSAGE =
	'Requested model or endpoint was not found (404). Verify the selected Model ID and Base URL in Settings.';

function normalizeErrorMessage(message: string): string {
	if (/^Error code:\s*404(?:\b|$)/i.test(message)) {
		return NOT_FOUND_ERROR_MESSAGE;
	}
	return message;
}

/**
 * Extract a normalized message, optional error code, limit, and retryAfter
 * from FastAPI, Pydantic 422, or Next.js BFF error payloads.
 */
export function extractErrorMessageAndCode(
	payload: unknown,
	fallback: string,
): ParsedApiError {
	const directString = readOptionalString(payload);
	if (directString !== undefined) {
		return { message: normalizeErrorMessage(directString) };
	}

	if (!isPlainRecord(payload)) {
		return { message: normalizeErrorMessage(fallback) };
	}

	let code = readOptionalString(payload.code);
	let limit = readOptionalNumber(payload.limit);
	let retryAfter = readOptionalNumber(
		payload.retry_after ?? payload.retryAfter,
	);
	let message: string | undefined;

	if (typeof payload.detail === 'string') {
		message = readOptionalString(payload.detail);
	} else if (isPlainRecord(payload.detail)) {
		code = readOptionalString(payload.detail.code) ?? code;
		limit = readOptionalNumber(payload.detail.limit) ?? limit;
		retryAfter =
			readOptionalNumber(
				payload.detail.retry_after ?? payload.detail.retryAfter,
			) ?? retryAfter;
		message =
			readOptionalString(payload.detail.message) ??
			readOptionalString(payload.detail.error);
	} else if (Array.isArray(payload.detail)) {
		message = formatValidationDetail(payload.detail);
	}

	if (message === undefined) {
		message =
			readOptionalString(payload.error) ??
			readOptionalString(payload.message) ??
			fallback;
	}

	return {
		message: normalizeErrorMessage(message),
		...(code !== undefined ? { code } : {}),
		...(limit !== undefined ? { limit } : {}),
		...(retryAfter !== undefined ? { retryAfter } : {}),
	};
}

/**
 * Convert an HTTP error response payload into a standard `Error` or `QuotaExceededError`.
 */
export function toApiError(
	status: number,
	payload: unknown,
	fallback: string,
	retryAfterHeader?: string | null,
): Error {
	const effectiveFallback =
		status === 404 ? NOT_FOUND_ERROR_MESSAGE : fallback;
	const parsed = extractErrorMessageAndCode(payload, effectiveFallback);
	const headerRetryAfter =
		retryAfterHeader !== undefined && retryAfterHeader !== null
			? readOptionalNumber(retryAfterHeader)
			: undefined;
	const retryAfter = parsed.retryAfter ?? headerRetryAfter;

	const isQuotaError =
		status === 429 ||
		Boolean(parsed.code?.startsWith('SANDBOX_')) ||
		Boolean(parsed.code?.startsWith('QUOTA_'));

	if (isQuotaError) {
		return new QuotaExceededError(parsed.message, {
			status,
			code: parsed.code,
			retryAfter,
			limit: parsed.limit,
		});
	}

	return new Error(parsed.message);
}
