import { API_ENDPOINTS } from '@/src/constants/api.constants';
import { proxyToAiBackend } from '@/src/lib/aiProxy';
import { requireTenantAuth } from '@/src/lib/verifyTenant';

export async function GET() {
	const tenant = await requireTenantAuth();
	if (tenant.error) {
		return tenant.error;
	}

	return proxyToAiBackend({
		path: API_ENDPOINTS.RAG.CAPABILITIES,
		method: 'GET',
		tenant,
		fallbackErrorMessage: 'Failed to load RAG capabilities',
	});
}
