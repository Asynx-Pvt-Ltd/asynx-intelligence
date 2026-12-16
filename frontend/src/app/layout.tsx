import { cn } from '@/src/lib/utils';
import { ClerkProvider } from '@clerk/nextjs';
import { Inter, JetBrains_Mono, Newsreader } from 'next/font/google';
import type { Metadata } from 'next';
import type React from 'react';
import { ThemeProvider } from '@/src/components/providers/themeProvider';
import './globals.css';

const inter = Inter({
	subsets: ['latin'],
	variable: '--font-inter',
	display: 'swap',
});

const newsreader = Newsreader({
	subsets: ['latin'],
	weight: ['400', '500'],
	style: ['normal', 'italic'],
	variable: '--font-newsreader',
	display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
	subsets: ['latin'],
	variable: '--font-jetbrains-mono',
	display: 'swap',
});

export const metadata: Metadata = {
	title: 'Keystone by Asynx — Enterprise AI Workspace',
	description:
		'Multi-model enterprise AI workspace with organization-scoped document intelligence, BYOK provider controls, and transparent reasoning — engineered by Asynx Engineering.',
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
				className={cn(inter.variable, newsreader.variable, jetbrainsMono.variable)}
				suppressHydrationWarning
			>
				<body className="font-sans antialiased">
					<ThemeProvider attribute="class" defaultTheme="system" enableSystem>
						{children}
					</ThemeProvider>
				</body>
			</html>
		</ClerkProvider>
	);
}
