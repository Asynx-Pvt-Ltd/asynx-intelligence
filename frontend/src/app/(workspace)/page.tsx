import { auth } from '@clerk/nextjs/server';
import { redirect } from 'next/navigation';
import LandingPage from '@/src/features/landing/components/LandingPage';

export default async function RootPage() {
	const { userId } = await auth({ treatPendingAsSignedOut: false });

	if (userId) {
		redirect('/workspace');
	}

	return <LandingPage />;
}
