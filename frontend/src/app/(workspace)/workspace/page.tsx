import { requirePageSession } from '@/src/lib/requirePageSession';
import { Home } from '@/src/features/home/components/home';

export default async function WorkspacePage() {
	await requirePageSession();
	return <Home />;
}
