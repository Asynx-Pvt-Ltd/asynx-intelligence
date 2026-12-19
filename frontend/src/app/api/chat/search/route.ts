import { API_ENDPOINTS } from '@/src/constants/api.constants';
import { proxyToAiBackend } from '@/src/lib/aiProxy';
import { requireTenantAuth } from '@/src/lib/verifyTenant';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
	const tenant = await requireTenantAuth();
	if (tenant.error) {
		return tenant.error;
	}

	const q = new URL(request.url).searchParams.get('q')?.trim() ?? '';
	if (q.length > 200) {
		return NextResponse.json(
			{ error: 'Search query must be 200 characters or less.' },
			{ status: 400 },
		);
	}

	return proxyToAiBackend({
		path: API_ENDPOINTS.CHAT.SEARCH,
		method: 'GET',
		tenant,
		query: { q },
		fallbackErrorMessage: 'Failed to search workspace',
	});
}
