import { API_ENDPOINTS } from '@/src/constants/api.constants';
import { proxyToAiBackend } from '@/src/lib/aiProxy';
import { requireTenantAuth } from '@/src/lib/verifyTenant';
import { NextRequest, NextResponse } from 'next/server';

type RouteContext = {
	params: Promise<{ id: string }>;
};

async function forwardMessageMutation(
	request: NextRequest,
	context: RouteContext,
	method: 'POST' | 'PATCH',
	fallbackErrorMessage: string,
): Promise<NextResponse> {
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

	const { id } = await context.params;
	return proxyToAiBackend({
		path: `${API_ENDPOINTS.CHAT.HISTORY}/${encodeURIComponent(id)}/messages`,
		method,
		tenant,
		body: raw as Record<string, unknown>,
		fallbackErrorMessage,
	});
}

export async function POST(request: NextRequest, context: RouteContext) {
	return forwardMessageMutation(
		request,
		context,
		'POST',
		'Failed to save message',
	);
}

export async function PATCH(request: NextRequest, context: RouteContext) {
	return forwardMessageMutation(
		request,
		context,
		'PATCH',
		'Failed to delete attached file from message',
	);
}
