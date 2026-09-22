import AuthWrapper from '@/src/features/auth/components/authWrapper';
import { SignIn } from '@clerk/nextjs';

const clerkAppearance = {
	variables: {
		colorPrimary: '#4f46e5',
		colorBackground: '#ffffff',
		colorText: '#0f172a',
		colorTextSecondary: '#64748b',
		colorNeutral: '#e2e8f0',
		colorInputBackground: '#f8fafc',
		colorInputText: '#0f172a',
		borderRadius: '6px',
		fontFamily: 'Inter, ui-sans-serif, system-ui, sans-serif',
		fontSize: '14px',
	},
	elements: {
		card: 'shadow-none bg-transparent p-0',
		headerTitle: 'text-lg font-semibold text-foreground tracking-tight',
		headerSubtitle: 'text-sm text-muted-foreground',
		socialButtonsBlockButton:
			'border border-border bg-background text-foreground hover:bg-muted rounded-md h-9 text-sm font-medium transition-colors',
		socialButtonsBlockButtonText: 'font-medium text-[13px]',
		dividerLine: 'bg-border',
		dividerText: 'text-muted-foreground text-xs',
		formFieldLabel: 'text-[13px] font-medium text-foreground mb-1',
		formFieldInput:
			'border border-border bg-background rounded-md h-9 px-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:ring-1 focus:ring-primary/30 transition-colors outline-none',
		formButtonPrimary:
			'bg-primary hover:bg-primary/90 text-primary-foreground rounded-md h-9 text-sm font-medium tracking-tight transition-colors',
		footerActionLink: 'text-primary hover:text-primary/80 font-medium transition-colors',
		footerActionText: 'text-muted-foreground text-sm',
		identityPreviewText: 'text-foreground',
		identityPreviewEditButton: 'text-primary hover:text-primary/80',
		formFieldSuccessText: 'text-green-600 text-xs',
		formFieldErrorText: 'text-destructive text-xs',
		alertText: 'text-sm',
		badge: 'rounded-md',
	},
};

export default function Page() {
	return (
		<AuthWrapper>
			<SignIn path="/sign-in" appearance={clerkAppearance} />
		</AuthWrapper>
	);
}
