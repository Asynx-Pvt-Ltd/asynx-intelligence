import { API_ENDPOINTS } from '@/src/constants/api.constants';
import { proxyToAiBackend } from '@/src/lib/aiProxy';
import { requireTenantAuth } from '@/src/lib/verifyTenant';
import { NextRequest, NextResponse } from 'next/server';

type RouteContext = {
	params: Promise<{ id: string; messageId: string }>;
};

export async function PUT(request: NextRequest, context: RouteContext) {
	const tenant = await requireTenantAuth();
	if (tenant.error) {
		return tenant.error;
	}

	const raw: unknown = await request.json().catch(() => null);
	if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
		return NextResponse.json(
			{ error: 'Invalid JSON request body' },
			{ status: 400 },
		);
	}

	const { id, messageId } = await context.params;
	return proxyToAiBackend({
		path: `${API_ENDPOINTS.CHAT.HISTORY}/${encodeURIComponent(id)}/messages/${encodeURIComponent(messageId)}`,
		method: 'PUT',
		tenant,
		body: raw as Record<string, unknown>,
	});
}

export async function DELETE(request: NextRequest, context: RouteContext) {
	const tenant = await requireTenantAuth();
	if (tenant.error) {
		return tenant.error;
	}

	const { id, messageId } = await context.params;
	const inclusive =
		new URL(request.url).searchParams.get('inclusive') ?? 'true';

	return proxyToAiBackend({
		path: `${API_ENDPOINTS.CHAT.HISTORY}/${encodeURIComponent(id)}/messages/${encodeURIComponent(messageId)}`,
		method: 'DELETE',
		tenant,
		query: { inclusive },
	});
}
