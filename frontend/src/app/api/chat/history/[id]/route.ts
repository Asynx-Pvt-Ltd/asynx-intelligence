import { API_ENDPOINTS } from '@/src/constants/api.constants';
import { proxyToAiBackend } from '@/src/lib/aiProxy';
import { requireTenantAuth } from '@/src/lib/verifyTenant';
import { NextRequest, NextResponse } from 'next/server';

type RouteContext = {
	params: Promise<{
		id: string;
	}>;
};

export async function GET(_: NextRequest, context: RouteContext) {
	const tenant = await requireTenantAuth();
	if (tenant.error) {
		return tenant.error;
	}

	const { id } = await context.params;
	return proxyToAiBackend({
		path: `${API_ENDPOINTS.CHAT.HISTORY}/${encodeURIComponent(id)}`,
		method: 'GET',
		tenant,
	});
}

export async function PATCH(req: NextRequest, context: RouteContext) {
	const tenant = await requireTenantAuth();
	if (tenant.error) {
		return tenant.error;
	}

	const { id } = await context.params;
	const raw: unknown = await req.json().catch(() => null);
	if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
		return NextResponse.json(
			{ error: 'Invalid JSON request body' },
			{ status: 400 },
		);
	}

	return proxyToAiBackend({
		path: `${API_ENDPOINTS.CHAT.HISTORY}/${encodeURIComponent(id)}`,
		method: 'PATCH',
		tenant,
		body: raw as Record<string, unknown>,
	});
}

export async function DELETE(_: NextRequest, context: RouteContext) {
	const tenant = await requireTenantAuth();
	if (tenant.error) {
		return tenant.error;
	}

	const { id } = await context.params;
	return proxyToAiBackend({
		path: `${API_ENDPOINTS.CHAT.HISTORY}/${encodeURIComponent(id)}`,
		method: 'DELETE',
		tenant,
	});
}
