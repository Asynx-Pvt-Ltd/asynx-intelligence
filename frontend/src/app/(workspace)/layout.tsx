import type React from 'react';
import { auth } from '@clerk/nextjs/server';
import AppShell from '@/src/components/layout/appShell';

export default async function WorkspaceLayout({
	children,
}: {
	children: React.ReactNode;
}) {
	const { userId } = await auth({ treatPendingAsSignedOut: false });

	if (!userId) {
		return <>{children}</>;
	}

	return (
		<div className="h-full">
			<AppShell>{children}</AppShell>
		</div>
	);
}
