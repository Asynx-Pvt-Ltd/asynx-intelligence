import { cn } from '@/src/lib/utils';
import { ClerkProvider } from '@clerk/nextjs';
import { Inter, JetBrains_Mono } from 'next/font/google';
import type React from 'react';
import { ThemeProvider } from '../components/providers/themeProvider';
import './globals.css';

const inter = Inter({
	subsets: ['latin'],
	variable: '--font-inter',
	display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
	subsets: ['latin'],
	variable: '--font-jetbrains-mono',
	display: 'swap',
});

export const metadata = {
	title: 'Aria — AI Assistant',
	description: 'Your intelligent work assistant by Asynx Engineering',
};

export default async function RootLayout({
	children,
}: {
	children: React.ReactNode;
}) {
	return (
		<ClerkProvider>
			<html
				lang="en"
				className={cn(inter.variable, jetbrainsMono.variable)}
				suppressHydrationWarning
			>
				<body className="font-sans antialiased">
					<ThemeProvider attribute="class" defaultTheme="light" enableSystem={false}>
						{children}
					</ThemeProvider>
				</body>
			</html>
		</ClerkProvider>
	);
}
