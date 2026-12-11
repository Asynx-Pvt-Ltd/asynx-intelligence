import { auth } from '@clerk/nextjs/server';
import { NextResponse } from 'next/server';

export interface RequireTenantAuthOptions {
	requireAdmin?: boolean;
}

export type TenantAuthSuccess = {
	userId: string;
	orgId: string;
	orgRole: string;
	isAdmin: boolean;
	error?: never;
};

export type TenantAuthFailure = {
	userId?: never;
	orgId?: never;
	orgRole?: never;
	isAdmin?: never;
	error: NextResponse;
};

export type TenantAuthResult = TenantAuthSuccess | TenantAuthFailure;

/**
 * Verify the active Clerk user and organization context (and optional org:admin role).
 */
export async function requireTenantAuth(
	options?: RequireTenantAuthOptions,
): Promise<TenantAuthResult> {
	const { userId, orgId, orgRole } = await auth();

	if (!userId) {
		return {
			error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }),
		};
	}

	if (!orgId) {
		return {
			error: NextResponse.json(
				{ error: 'No active organization selected' },
				{ status: 400 },
			),
		};
	}

	const resolvedRole = orgRole ?? 'org:member';
	const isAdmin = resolvedRole === 'org:admin';

	if (options?.requireAdmin && !isAdmin) {
		return {
			error: NextResponse.json(
				{ error: 'Organization admin role required' },
				{ status: 403 },
			),
		};
	}

	return {
		userId,
		orgId,
		orgRole: resolvedRole,
		isAdmin,
	};
}
