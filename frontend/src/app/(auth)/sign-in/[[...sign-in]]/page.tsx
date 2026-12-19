import type { Metadata } from 'next';
import AuthWrapper from '@/src/features/auth/components/authWrapper';
import { SignIn } from '@clerk/nextjs';

export const metadata: Metadata = {
	title: 'Sign In',
	description: "Sign in to your organization's Keystone AI workspace.",
	robots: {
		index: false,
		follow: false,
	},
};

const clerkAppearance = {
	variables: {
		borderRadius: '8px',
		fontFamily: 'Inter, ui-sans-serif, system-ui, sans-serif',
		fontSize: '14px',
	},
	elements: {
		cardBox: 'shadow-none border border-border rounded-2xl bg-card',
		card: 'shadow-none bg-card p-6',
		headerTitle: 'text-lg font-semibold text-foreground tracking-tight',
		headerSubtitle: 'text-sm text-muted-foreground',
		socialButtonsBlockButton:
			'border border-border bg-background text-foreground hover:bg-muted rounded-lg h-9 text-sm font-medium transition-colors',
		socialButtonsBlockButtonText: 'font-medium text-[13px]',
		dividerLine: 'bg-border',
		dividerText: 'text-muted-foreground text-xs',
		formFieldLabel: 'text-[13px] font-medium text-foreground mb-1',
		formFieldInput:
			'border border-border bg-background rounded-lg h-9 px-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/20 transition-colors outline-none',
		formButtonPrimary:
			'bg-primary hover:bg-primary/90 text-primary-foreground rounded-lg h-9 text-sm font-medium tracking-tight transition-colors',
		footerActionLink: 'text-primary hover:text-primary/80 font-medium transition-colors',
		footerActionText: 'text-muted-foreground text-sm',
		identityPreviewText: 'text-foreground',
		identityPreviewEditButton: 'text-primary hover:text-primary/80',
		formFieldSuccessText: 'text-emerald-600 text-xs',
		formFieldErrorText: 'text-destructive text-xs',
		alertText: 'text-sm',
		badge: 'rounded-md',
	},
};

export default function Page() {
	return (
		<AuthWrapper>
			<SignIn
				path="/sign-in"
				fallbackRedirectUrl="/workspace"
				appearance={clerkAppearance}
			/>
		</AuthWrapper>
	);
}
