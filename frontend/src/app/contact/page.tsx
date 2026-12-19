import type { Metadata } from 'next';
import ContactPageView from '@/src/features/contact/components/ContactPageView';

export const metadata: Metadata = {
	title: 'Book a Founder Walkthrough',
	description:
		'Talk directly with Asynx founders about deploying private company AI on your own AI keys or servers. Replies within 4 business hours.',
	alternates: {
		canonical: '/contact',
		languages: {
			en: '/contact',
			de: '/contact?lang=de',
			ar: '/contact?lang=ar',
			fr: '/contact?lang=fr',
			es: '/contact?lang=es',
			'x-default': '/contact',
		},
	},
	openGraph: {
		title: 'Book a Founder Walkthrough | Keystone by Asynx',
		description:
			'Talk directly with Asynx founders about deploying private company AI on your own AI keys or servers. Replies within 4 business hours.',
		url: '/contact',
	},
	twitter: {
		card: 'summary_large_image',
		title: 'Book a Founder Walkthrough | Keystone by Asynx',
		description:
			'Deploy private company AI on your own AI keys or servers. Replies within 4 business hours.',
	},
};

export default function ContactPage() {
	return <ContactPageView />;
}
