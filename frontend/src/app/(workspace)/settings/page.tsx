import { requirePageSession } from '@/src/lib/requirePageSession';
import SettingsView from '@/src/features/settings/components/settingsView';

export default async function Page() {
	await requirePageSession();
	return <SettingsView />;
}
