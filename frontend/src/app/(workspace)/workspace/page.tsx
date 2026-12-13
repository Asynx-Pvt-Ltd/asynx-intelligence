import { auth } from '@clerk/nextjs/server';
import { Home } from '@/src/features/home/components/home';

export default async function WorkspacePage() {
	await auth.protect();
	return <Home />;
}
