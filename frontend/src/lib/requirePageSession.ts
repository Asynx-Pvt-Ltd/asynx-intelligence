import { auth } from '@clerk/nextjs/server';

/**
 * Ensures the visitor holds a Clerk session on protected workspace pages.
 * Uses `treatPendingAsSignedOut: false` so pending organization-selection
 * sessions enter AppShell and resolve via OrganizationGate in-app instead of
 * bouncing in a redirect loop to Clerk's hosted `/sign-in/tasks` portal.
 */
export async function requirePageSession() {
	const session = await auth({ treatPendingAsSignedOut: false });
	if (!session.userId) {
		return session.redirectToSignIn();
	}
	return session;
}
