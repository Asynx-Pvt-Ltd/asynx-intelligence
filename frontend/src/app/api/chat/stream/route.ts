import { API_ENDPOINTS } from '@/src/constants/api.constants';
import { proxyToAiBackend } from '@/src/lib/aiProxy';
import { requireTenantAuth } from '@/src/lib/verifyTenant';
import { chatRequestSchema } from '@/src/validations/chat.validator';
import { NextRequest, NextResponse } from 'next/server';
import z from 'zod';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function POST(req: NextRequest) {
	const tenant = await requireTenantAuth();
	if (tenant.error) {
		return tenant.error;
	}

	const json: unknown = await req.json().catch(() => null);
	const validated = chatRequestSchema.safeParse(json);

	if (!validated.success) {
		return NextResponse.json(
			{ error: 'Invalid request', details: z.treeifyError(validated.error) },
			{ status: 400 },
		);
	}

	return proxyToAiBackend({
		path: API_ENDPOINTS.CHAT.STREAM,
		method: 'POST',
		tenant,
		body: validated.data,
		stream: true,
	});
}
