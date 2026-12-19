import { API_ENDPOINTS } from '@/src/constants/api.constants';
import { proxyToAiBackend } from '@/src/lib/aiProxy';
import { requireTenantAuth } from '@/src/lib/verifyTenant';
import { patchDocumentSchema } from '@/src/validations/rag.validator';
import { NextRequest, NextResponse } from 'next/server';
import z from 'zod';

type RouteContext = {
	params: Promise<{ id: string }>;
};

export async function PATCH(request: NextRequest, context: RouteContext) {
	const tenant = await requireTenantAuth();
	if (tenant.error) {
		return tenant.error;
	}

	const raw: unknown = await request.json().catch(() => null);
	const parsed = patchDocumentSchema.safeParse(raw);

	if (!parsed.success) {
		return NextResponse.json(
			{
				error: 'Validation failed',
				fields: z.treeifyError(parsed.error),
			},
			{ status: 400 },
		);
	}

	const { id } = await context.params;
	return proxyToAiBackend({
		path: `${API_ENDPOINTS.RAG.DOCUMENTS}/${encodeURIComponent(id)}`,
		method: 'PATCH',
		tenant,
		body: parsed.data,
		fallbackErrorMessage: 'Failed to update document',
	});
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
	const tenant = await requireTenantAuth();
	if (tenant.error) {
		return tenant.error;
	}

	const { id } = await context.params;
	return proxyToAiBackend({
		path: `${API_ENDPOINTS.RAG.DOCUMENTS}/${encodeURIComponent(id)}`,
		method: 'DELETE',
		tenant,
		fallbackErrorMessage: 'Failed to delete document',
	});
}
