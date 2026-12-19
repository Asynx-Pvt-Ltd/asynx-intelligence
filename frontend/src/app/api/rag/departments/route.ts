import { API_ENDPOINTS } from '@/src/constants/api.constants';
import { proxyToAiBackend } from '@/src/lib/aiProxy';
import { requireTenantAuth } from '@/src/lib/verifyTenant';
import { createDepartmentSchema } from '@/src/validations/rag.validator';
import { NextRequest, NextResponse } from 'next/server';
import z from 'zod';

export async function GET() {
	const tenant = await requireTenantAuth();
	if (tenant.error) {
		return tenant.error;
	}

	return proxyToAiBackend({
		path: API_ENDPOINTS.RAG.DEPARTMENTS,
		method: 'GET',
		tenant,
		fallbackErrorMessage: 'Failed to load departments',
	});
}

export async function POST(request: NextRequest) {
	const tenant = await requireTenantAuth();
	if (tenant.error) {
		return tenant.error;
	}

	const raw: unknown = await request.json().catch(() => null);
	const parsed = createDepartmentSchema.safeParse(raw);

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
		path: API_ENDPOINTS.RAG.DEPARTMENTS,
		method: 'POST',
		tenant,
		body: parsed.data,
		fallbackErrorMessage: 'Failed to create department',
	});
}
