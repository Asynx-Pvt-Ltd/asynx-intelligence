import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { API_ENDPOINTS } from '@/src/constants/api.constants';
import { SUPPORTED_LOCALES } from '@/src/i18n/locales';
import { proxyToAiBackend } from '@/src/lib/aiProxy';

const optionalTrimmed = (max: number) =>
	z
		.string()
		.max(max)
		.optional()
		.transform((val) => {
			const trimmed = val?.trim();
			return trimmed && trimmed.length > 0 ? trimmed : undefined;
		});

const DEPLOYMENT_POSTURE_MAP = {
	managed_sandbox: 'sandbox',
	cloud_byok: 'byok',
	private_mlx: 'private',
	enterprise_evaluation: 'unsure',
	sandbox: 'sandbox',
	byok: 'byok',
	private: 'private',
	unsure: 'unsure',
} as const;

const contactSchema = z.object({
	name: z.string().trim().min(2, 'Name must be at least 2 characters').max(120),
	email: z
		.string()
		.trim()
		.email('Please provide a valid work email address')
		.max(254),
	company: z
		.string()
		.trim()
		.min(2, 'Company must be at least 2 characters')
		.max(160),
	role: optionalTrimmed(120),
	phone: optionalTrimmed(40),
	team_size: optionalTrimmed(40),
	deployment_interest: z
		.enum([
			'managed_sandbox',
			'cloud_byok',
			'private_mlx',
			'enterprise_evaluation',
			'sandbox',
			'byok',
			'private',
			'unsure',
		])
		.optional()
		.default('byok'),
	message: z
		.string()
		.trim()
		.min(10, 'Message must be at least 10 characters')
		.max(4000),
	locale: z.enum(SUPPORTED_LOCALES).optional().default('en'),
	source_url: optionalTrimmed(500),
	website_honeypot: z.string().max(200).optional().default(''),
});

export async function POST(request: NextRequest) {
	const raw: unknown = await request.json().catch(() => null);
	if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
		return NextResponse.json(
			{ error: 'Invalid JSON request body' },
			{ status: 400 },
		);
	}

	const parsed = contactSchema.safeParse(raw);
	if (!parsed.success) {
		const firstIssue = parsed.error.issues[0];
		return NextResponse.json(
			{
				error: firstIssue?.message ?? 'Invalid inquiry fields',
				field: firstIssue?.path?.[0],
			},
			{ status: 400 },
		);
	}

	// Silently accept bot submissions caught by the hidden honeypot field
	if (parsed.data.website_honeypot.trim().length > 0) {
		return NextResponse.json(
			{ status: 'accepted', message: 'Inquiry received' },
			{ status: 202 },
		);
	}

	const forwardedHeaders: Record<string, string> = {};
	const forwardedFor = request.headers.get('x-forwarded-for');
	if (forwardedFor) {
		forwardedHeaders['X-Forwarded-For'] = forwardedFor;
	}
	const userAgent = request.headers.get('user-agent');
	if (userAgent) {
		forwardedHeaders['User-Agent'] = userAgent;
	}

	return proxyToAiBackend({
		path: API_ENDPOINTS.CONTACT.SUBMIT,
		method: 'POST',
		body: {
			name: parsed.data.name,
			email: parsed.data.email,
			company: parsed.data.company,
			...(parsed.data.role ? { role: parsed.data.role } : {}),
			...(parsed.data.phone ? { phone: parsed.data.phone } : {}),
			...(parsed.data.team_size ? { team_size: parsed.data.team_size } : {}),
			deployment_interest:
				DEPLOYMENT_POSTURE_MAP[parsed.data.deployment_interest],
			message: parsed.data.message,
			locale: parsed.data.locale,
			...(parsed.data.source_url
				? { source_url: parsed.data.source_url }
				: {}),
			website_honeypot: '',
		},
		headers: forwardedHeaders,
		fallbackErrorMessage: 'Failed to submit inquiry',
	});
}
