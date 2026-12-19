import { API_ENDPOINTS } from '@/src/constants/api.constants';
import { extractErrorMessageAndCode } from '@/src/lib/apiError';
import { NextResponse } from 'next/server';

export interface TenantProxyIdentity {
	userId: string;
	orgId: string;
	orgRole: string;
}

export interface ProxyToAiBackendOptions {
	path: string;
	method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
	tenant?: TenantProxyIdentity;
	body?: BodyInit | Record<string, unknown> | null;
	query?: Record<string, string | number | boolean | undefined>;
	headers?: Record<string, string>;
	stream?: boolean;
	fallbackErrorMessage?: string;
}

function isRawBodyInit(value: unknown): value is BodyInit {
	return (
		typeof value === 'string' ||
		value instanceof FormData ||
		value instanceof URLSearchParams ||
		value instanceof Blob ||
		value instanceof ArrayBuffer ||
		ArrayBuffer.isView(value) ||
		value instanceof ReadableStream
	);
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function buildUpstreamErrorResponse(
	upstream: Response,
	rawText: string,
	fallbackMessage: string,
): NextResponse {
	const responseHeaders: Record<string, string> = {
		'Content-Type':
			upstream.headers.get('Content-Type') ?? 'application/json',
	};

	const retryAfter = upstream.headers.get('Retry-After');
	if (retryAfter) {
		responseHeaders['Retry-After'] = retryAfter;
	}

	if (rawText) {
		try {
			const parsed: unknown = JSON.parse(rawText);
			if (isPlainRecord(parsed)) {
				const {
					message,
					code,
					limit,
					retryAfter: parsedRetryAfter,
				} = extractErrorMessageAndCode(parsed, fallbackMessage);

				return NextResponse.json(
					{
						...parsed,
						error: message,
						...(code !== undefined && parsed.code === undefined
							? { code }
							: {}),
						...(limit !== undefined && parsed.limit === undefined
							? { limit }
							: {}),
						...(parsedRetryAfter !== undefined &&
						parsed.retry_after === undefined
							? { retry_after: parsedRetryAfter }
							: {}),
					},
					{ status: upstream.status, headers: responseHeaders },
				);
			}
		} catch {
			// Fall through to raw text response
		}
	}

	return new NextResponse(rawText || fallbackMessage, {
		status: upstream.status,
		headers: responseHeaders,
	});
}

/**
 * Forward an authenticated Next.js BFF request to the FastAPI AI backend
 * with internal service-to-service credentials and tenant identity headers.
 */
export async function proxyToAiBackend({
	path,
	method = 'GET',
	tenant,
	body,
	query,
	headers = {},
	stream = false,
	fallbackErrorMessage = 'Upstream AI backend request failed',
}: ProxyToAiBackendOptions): Promise<NextResponse> {
	const serverUrl = API_ENDPOINTS.SERVER_URL.trim();
	if (!serverUrl || !/^https?:\/\//i.test(serverUrl)) {
		return NextResponse.json(
			{ error: 'AI_BACKEND_URL is not configured or invalid' },
			{ status: 503 },
		);
	}

	const baseUrl = serverUrl.replace(/\/+$/, '');
	const normalizedPath = path.startsWith('/') ? path : `/${path}`;
	const targetUrl = new URL(`${baseUrl}${normalizedPath}`);

	if (query) {
		for (const [key, value] of Object.entries(query)) {
			if (value !== undefined) {
				targetUrl.searchParams.set(key, String(value));
			}
		}
	}

	const upstreamHeaders: Record<string, string> = {
		Accept: stream ? 'text/event-stream' : 'application/json',
		...(tenant
			? {
					'X-Tenant-Org-Id': tenant.orgId,
					'X-Tenant-User-Id': tenant.userId,
					'X-Tenant-Role': tenant.orgRole,
				}
			: {}),
		...headers,
	};

	const internalApiKey = process.env.INTERNAL_API_KEY;
	if (internalApiKey) {
		upstreamHeaders['X-Internal-API-Key'] = internalApiKey;
	}

	let serializedBody: BodyInit | undefined;
	if (body !== undefined && body !== null) {
		if (body instanceof FormData) {
			for (const headerKey of Object.keys(upstreamHeaders)) {
				if (headerKey.toLowerCase() === 'content-type') {
					delete upstreamHeaders[headerKey];
				}
			}
			serializedBody = body;
		} else if (isRawBodyInit(body)) {
			serializedBody = body;
		} else {
			serializedBody = JSON.stringify(body);
			if (
				!Object.keys(upstreamHeaders).some(
					(headerKey) => headerKey.toLowerCase() === 'content-type',
				)
			) {
				upstreamHeaders['Content-Type'] = 'application/json';
			}
		}
	}

	try {
		const upstream = await fetch(targetUrl.toString(), {
			method,
			headers: upstreamHeaders,
			body: serializedBody,
			cache: 'no-store',
			signal: stream ? undefined : AbortSignal.timeout(45_000),
		});

		if (stream) {
			if (!upstream.ok || !upstream.body) {
				const errorText = await upstream.text();
				return buildUpstreamErrorResponse(
					upstream,
					errorText,
					fallbackErrorMessage,
				);
			}

			return new NextResponse(upstream.body, {
				status: 200,
				headers: {
					'Content-Type': 'text/event-stream; charset=utf-8',
					'Cache-Control': 'no-cache, no-transform',
					Connection: 'keep-alive',
					'X-Accel-Buffering': 'no',
				},
			});
		}

		if (
			upstream.status === 204 ||
			upstream.status === 205 ||
			upstream.status === 304
		) {
			return new NextResponse(null, { status: upstream.status });
		}

		const rawText = await upstream.text();
		if (!upstream.ok) {
			return buildUpstreamErrorResponse(
				upstream,
				rawText,
				fallbackErrorMessage,
			);
		}

		return new NextResponse(rawText, {
			status: upstream.status,
			headers: {
				'Content-Type':
					upstream.headers.get('Content-Type') ?? 'application/json',
			},
		});
	} catch (err) {
		console.error(`AI backend proxy error (${method} ${normalizedPath}):`, err);
		if (err instanceof Error && err.name === 'TimeoutError') {
			return NextResponse.json(
				{ error: 'AI service timed out. Please try again.' },
				{ status: 504 },
			);
		}
		return NextResponse.json(
			{ error: 'AI service unavailable. Ensure the AI backend is running.' },
			{ status: 503 },
		);
	}
}
