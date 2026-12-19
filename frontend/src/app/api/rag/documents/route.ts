import { API_ENDPOINTS } from '@/src/constants/api.constants';
import { proxyToAiBackend } from '@/src/lib/aiProxy';
import { requireTenantAuth } from '@/src/lib/verifyTenant';
import { NextRequest } from 'next/server';

export async function GET(request: NextRequest) {
	const tenant = await requireTenantAuth();
	if (tenant.error) {
		return tenant.error;
	}

	const searchParams = new URL(request.url).searchParams;
	const q = searchParams.get('q')?.trim() || undefined;
	const departmentId = searchParams.get('department_id')?.trim() || undefined;
	const scopeType = searchParams.get('scope_type')?.trim() || undefined;
	const status = searchParams.get('status')?.trim() || undefined;

	return proxyToAiBackend({
		path: API_ENDPOINTS.RAG.DOCUMENTS,
		method: 'GET',
		tenant,
		query: {
			q,
			department_id: departmentId,
			scope_type: scopeType,
			status,
		},
		fallbackErrorMessage: 'Failed to load documents',
	});
}
