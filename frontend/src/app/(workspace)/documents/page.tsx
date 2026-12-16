import { requirePageSession } from '@/src/lib/requirePageSession';
import DocumentsView from '@/src/features/documents/components/documentsView';

export default async function Page() {
	await requirePageSession();
	return <DocumentsView />;
}
