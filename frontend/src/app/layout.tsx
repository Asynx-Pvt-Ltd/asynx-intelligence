import { cn } from '@/src/lib/utils';
import { ClerkProvider } from '@clerk/nextjs';
import {
	IBM_Plex_Sans_Arabic,
	Inter,
	JetBrains_Mono,
	Plus_Jakarta_Sans,
} from 'next/font/google';
import type { Metadata } from 'next';
import type React from 'react';
import { ThemeProvider } from '@/src/components/providers/themeProvider';
import { I18nProvider } from '@/src/i18n/I18nProvider';
import './globals.css';

const inter = Inter({
	subsets: ['latin'],
	variable: '--font-inter',
	display: 'swap',
});

const plusJakartaSans = Plus_Jakarta_Sans({
	subsets: ['latin'],
	weight: ['400', '500', '600', '700'],
	variable: '--font-jakarta',
	display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
	subsets: ['latin'],
	variable: '--font-jetbrains-mono',
	display: 'swap',
});

const ibmPlexArabic = IBM_Plex_Sans_Arabic({
	subsets: ['arabic'],
	weight: ['400', '500', '600', '700'],
	variable: '--font-arabic',
	display: 'swap',
});

const appUrl = (
	process.env.NEXT_PUBLIC_APP_URL || 'https://keystone.asynx.in'
).replace(/\/+$/, '');

export const metadata: Metadata = {
	metadataBase: new URL(appUrl),
	title: {
		default: 'Keystone by Asynx | Cited Company AI, Your Keys or Server',
		template: '%s | Keystone by Asynx',
	},
	description:
		'Page-cited AI for 11–250 person teams across 12 file formats. Set department access and use your own AI keys or private server. Free sandbox.',
	keywords: [
		'private company AI with page citations',
		'bring your own AI keys workspace',
		'department isolated AI chatbot',
		'self-hosted company AI workspace',
		'document AI OpenAI Claude Grok',
		'11-250 employee AI document search',
		'company contract review AI with page numbers',
		'Unternehmens-KI mit Seitenbelegen',
		'eigene KI-Schlüssel Workspace',
		'ذكاء اصطناعي خاص للشركات مع أرقام الصفحات',
		'espace IA privé avec citations de page',
		'IA privada de empresa con citas de página',
		'Keystone by Asynx',
	],
	authors: [{ name: 'Asynx', url: 'https://asynx.in' }],
	creator: 'Asynx',
	publisher: 'Asynx',
	alternates: {
		canonical: '/',
		languages: {
			en: '/',
			de: '/?lang=de',
			ar: '/?lang=ar',
			fr: '/?lang=fr',
			es: '/?lang=es',
			'x-default': '/',
		},
	},
	openGraph: {
		type: 'website',
		url: '/',
		siteName: 'Keystone by Asynx',
		title: 'Keystone by Asynx: Cited Company AI on Your Keys or Server',
		description:
			'Department-locked AI across 12 file formats with page citations. Use OpenAI, Claude, Grok keys, or a private server. Free 25-chat sandbox.',
		locale: 'en_US',
		alternateLocale: ['de_DE', 'ar_AE', 'fr_FR', 'es_ES'],
	},
	twitter: {
		card: 'summary_large_image',
		title: 'Keystone by Asynx: Cited Company AI on Your Keys or Server',
		description:
			'Department-locked AI across 12 file formats with page citations. Use OpenAI, Claude, Grok keys, or a private server. Free 25-chat sandbox.',
	},
	robots: {
		index: true,
		follow: true,
		googleBot: {
			index: true,
			follow: true,
			'max-image-preview': 'large',
			'max-snippet': -1,
		},
	},
};

export default async function RootLayout({
	children,
}: {
	children: React.ReactNode;
}) {
	return (
		<ClerkProvider
			signInUrl="/sign-in"
			signUpUrl="/sign-up"
			signInFallbackRedirectUrl="/workspace"
			signUpFallbackRedirectUrl="/workspace"
			afterSignOutUrl="/"
		>
			<html
				lang="en"
				dir="ltr"
				className={cn(
					inter.variable,
					plusJakartaSans.variable,
					jetbrainsMono.variable,
					ibmPlexArabic.variable,
				)}
				suppressHydrationWarning
			>
				<body className="font-sans antialiased">
					<ThemeProvider attribute="class" defaultTheme="system" enableSystem>
						<I18nProvider>{children}</I18nProvider>
					</ThemeProvider>
				</body>
			</html>
		</ClerkProvider>
	);
}
