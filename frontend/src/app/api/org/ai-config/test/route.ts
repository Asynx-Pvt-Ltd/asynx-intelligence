import { API_ENDPOINTS } from '@/src/constants/api.constants';
import { proxyToAiBackend } from '@/src/lib/aiProxy';
import { requireTenantAuth } from '@/src/lib/verifyTenant';
import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 30;

export async function POST(request: NextRequest) {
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
		path: API_ENDPOINTS.ORG.AI_CONFIG_TEST,
		method: 'POST',
		tenant,
		body: raw as Record<string, unknown>,
		fallbackErrorMessage: 'Failed to test organization AI config',
	});
}
