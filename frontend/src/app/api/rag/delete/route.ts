import { API_ENDPOINTS } from '@/src/constants/api.constants';
import { proxyToAiBackend } from '@/src/lib/aiProxy';
import { requireTenantAuth } from '@/src/lib/verifyTenant';
import { ragDeleteSchema } from '@/src/validations/rag.validator';
import { NextRequest, NextResponse } from 'next/server';
import z from 'zod';

export async function DELETE(request: NextRequest) {
	const tenant = await requireTenantAuth();
	if (tenant.error) {
		return tenant.error;
	}

	const raw: unknown = await request.json().catch(() => null);
	const parsed = ragDeleteSchema.safeParse(raw);

	if (!parsed.success) {
		return NextResponse.json(
			{
				error: 'Validation failed',
				fields: z.treeifyError(parsed.error),
			},
			{ status: 400 },
		);
	}

	return proxyToAiBackend({
		path: API_ENDPOINTS.RAG.DELETE,
		method: 'DELETE',
		tenant,
		body: parsed.data,
		fallbackErrorMessage: 'Failed to delete document(s)',
	});
}
