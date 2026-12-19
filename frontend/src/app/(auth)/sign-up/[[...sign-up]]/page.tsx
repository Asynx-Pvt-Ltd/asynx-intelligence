import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

export const metadata: Metadata = {
	title: 'Create Workspace',
	description: "Create an organization workspace on Keystone by Asynx.",
	robots: {
		index: false,
		follow: false,
	},
};

export default function Page() {
	return redirect('/sign-in');
}
