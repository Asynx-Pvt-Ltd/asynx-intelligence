import { API_ENDPOINTS } from '@/src/constants/api.constants';
import { proxyToAiBackend } from '@/src/lib/aiProxy';
import { requireTenantAuth } from '@/src/lib/verifyTenant';
import { ragUploadSchema } from '@/src/validations/rag.validator';
import { NextRequest, NextResponse } from 'next/server';
import z from 'zod';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

function optionalFormString(value: FormDataEntryValue | null): string | undefined {
	if (typeof value !== 'string') return undefined;
	const trimmed = value.trim();
	return trimmed.length > 0 ? trimmed : undefined;
}

export async function POST(request: NextRequest) {
	const tenant = await requireTenantAuth();
	if (tenant.error) {
		return tenant.error;
	}

	let formData: FormData;
	try {
		formData = await request.formData();
	} catch {
		return NextResponse.json(
			{ error: 'Invalid multipart form data' },
			{ status: 400 },
		);
	}

	const parsed = ragUploadSchema.safeParse({
		file: formData.get('file'),
		org_id: tenant.orgId,
		user_id: tenant.userId,
		scope_type: optionalFormString(formData.get('scope_type')) ?? 'thread',
		conversation_id: optionalFormString(formData.get('conversation_id')),
		department_id: optionalFormString(formData.get('department_id')),
		visibility: optionalFormString(formData.get('visibility')) ?? 'all_members',
		chunk_size: formData.get('chunk_size') ?? 1000,
		chunk_overlap: formData.get('chunk_overlap') ?? 200,
		parser_strategy: formData.get('parser_strategy') ?? 'speed',
	});

	if (!parsed.success) {
		return NextResponse.json(
			{
				error: 'Validation failed',
				fields: z.treeifyError(parsed.error),
			},
			{ status: 400 },
		);
	}

	const {
		file,
		scope_type,
		conversation_id,
		department_id,
		visibility,
		chunk_size,
		chunk_overlap,
		parser_strategy,
	} = parsed.data;

	const forwardFormData = new FormData();
	forwardFormData.append('file', file, file.name);
	forwardFormData.append('chunk_size', String(chunk_size));
	forwardFormData.append('user_id', tenant.userId);
	forwardFormData.append('org_id', tenant.orgId);
	forwardFormData.append('scope_type', scope_type);
	forwardFormData.append('visibility', visibility);
	if (conversation_id) {
		forwardFormData.append('conversation_id', conversation_id);
	}
	if (department_id) {
		forwardFormData.append('department_id', department_id);
	}
	forwardFormData.append('chunk_overlap', String(chunk_overlap));
	forwardFormData.append('parser_strategy', parser_strategy);

	return proxyToAiBackend({
		path: API_ENDPOINTS.RAG.UPLOAD,
		method: 'POST',
		tenant,
		body: forwardFormData,
		fallbackErrorMessage: 'Failed to upload document',
	});
}
