import { auth } from '@clerk/nextjs/server';
import SettingsView from '@/src/features/settings/components/settingsView';

export default async function Page() {
	await auth.protect();
	return <SettingsView />;
}
