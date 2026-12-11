import { API_ENDPOINTS } from '@/src/constants/api.constants';
import { proxyToAiBackend } from '@/src/lib/aiProxy';
import { requireTenantAuth } from '@/src/lib/verifyTenant';
import { NextRequest, NextResponse } from 'next/server';

export async function GET() {
	const tenant = await requireTenantAuth();
	if (tenant.error) {
		return tenant.error;
	}

	return proxyToAiBackend({
		path: API_ENDPOINTS.ORG.AI_CONFIG,
		method: 'GET',
		tenant,
		fallbackErrorMessage: 'Failed to load organization AI config',
	});
}

export async function PUT(request: NextRequest) {
	const tenant = await requireTenantAuth({ requireAdmin: true });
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

	return proxyToAiBackend({
		path: API_ENDPOINTS.ORG.AI_CONFIG,
		method: 'PUT',
		tenant,
		body: raw as Record<string, unknown>,
		fallbackErrorMessage: 'Failed to update organization AI config',
	});
}

export async function DELETE() {
	const tenant = await requireTenantAuth({ requireAdmin: true });
	if (tenant.error) {
		return tenant.error;
	}

	return proxyToAiBackend({
		path: API_ENDPOINTS.ORG.AI_CONFIG,
		method: 'DELETE',
		tenant,
		fallbackErrorMessage: 'Failed to delete organization AI config',
	});
}
