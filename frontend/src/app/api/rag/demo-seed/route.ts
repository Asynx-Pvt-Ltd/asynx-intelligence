import { API_ENDPOINTS } from '@/src/constants/api.constants';
import { proxyToAiBackend } from '@/src/lib/aiProxy';
import { requireTenantAuth } from '@/src/lib/verifyTenant';

export async function POST() {
	const tenant = await requireTenantAuth();
	if (tenant.error) {
		return tenant.error;
	}

	return proxyToAiBackend({
		path: API_ENDPOINTS.RAG.DEMO_SEED,
		method: 'POST',
		tenant,
		fallbackErrorMessage: 'Failed to seed sample company vault',
	});
}
