import { auth } from '@clerk/nextjs/server';
import DocumentsView from '@/src/features/documents/components/documentsView';

export default async function Page() {
	await auth.protect();
	return <DocumentsView />;
}
