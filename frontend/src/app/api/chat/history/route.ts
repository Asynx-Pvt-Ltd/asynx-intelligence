import { API_ENDPOINTS } from '@/src/constants/api.constants';
import { proxyToAiBackend } from '@/src/lib/aiProxy';
import { requireTenantAuth } from '@/src/lib/verifyTenant';
import { NextRequest, NextResponse } from 'next/server';

function parseBoundedInt(
	raw: string | null,
	defaultValue: number,
	min: number,
	max: number,
): number {
	if (raw === null || raw.trim() === '') {
		return defaultValue;
	}
	const parsed = Number(raw);
	if (!Number.isFinite(parsed)) {
		return defaultValue;
	}
	return Math.min(max, Math.max(min, Math.floor(parsed)));
}

export async function GET(req: NextRequest) {
	const tenant = await requireTenantAuth();
	if (tenant.error) {
		return tenant.error;
	}

	const searchParams = new URL(req.url).searchParams;
	const skip = parseBoundedInt(searchParams.get('skip'), 0, 0, 100_000);
	const limit = parseBoundedInt(searchParams.get('limit'), 100, 1, 1000);

	return proxyToAiBackend({
		path: API_ENDPOINTS.CHAT.HISTORY,
		method: 'GET',
		tenant,
		query: {
			skip,
			limit,
		},
	});
}

export async function POST(req: NextRequest) {
	const tenant = await requireTenantAuth();
	if (tenant.error) {
		return tenant.error;
	}

	const raw: unknown = await req.json().catch(() => ({}));
	const body =
		typeof raw === 'object' && raw !== null && !Array.isArray(raw)
			? (raw as Record<string, unknown>)
			: {};

	if (body.title !== undefined && typeof body.title !== 'string') {
		return NextResponse.json(
			{ error: 'title must be a string' },
			{ status: 400 },
		);
	}

	const trimmedTitle =
		typeof body.title === 'string' ? body.title.trim() : '';
	if (trimmedTitle.length > 255) {
		return NextResponse.json(
			{ error: 'title must be between 1 and 255 characters' },
			{ status: 400 },
		);
	}

	const payload: Record<string, unknown> = {
		title: trimmedTitle.length > 0 ? trimmedTitle : 'New Chat',
		...(typeof body.is_draft === 'boolean'
			? { is_draft: body.is_draft }
			: {}),
	};

	return proxyToAiBackend({
		path: API_ENDPOINTS.CHAT.HISTORY,
		method: 'POST',
		tenant,
		body: payload,
	});
}
