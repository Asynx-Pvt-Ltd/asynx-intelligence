'use client';

import { OrganizationList } from '@clerk/nextjs';
import { Building2, Database, KeyRound, ShieldCheck } from 'lucide-react';
import Logo from '@/src/components/ui/logo';

const TRUST_POINTS = [
	{
		icon: ShieldCheck,
		label: 'Org-Isolated PGVector',
	},
	{
		icon: Database,
		label: 'Scoped Thread History',
	},
	{
		icon: KeyRound,
		label: 'BYOK & Sandbox Controls',
	},
] as const;

const orgListAppearance = {
	variables: {
		borderRadius: '10px',
		fontFamily: 'Inter, ui-sans-serif, system-ui, sans-serif',
		fontSize: '14px',
	},
	elements: {
		rootBox: 'w-full flex justify-center',
		cardBox:
			'w-full shadow-none border border-border rounded-2xl bg-card overflow-hidden',
		card: 'shadow-none bg-card p-5 w-full',
		headerTitle: 'text-[15px] font-semibold text-foreground tracking-tight',
		headerSubtitle: 'text-[12.5px] text-muted-foreground',
		organizationPreviewMainIdentifier: 'text-[13.5px] font-medium text-foreground',
		organizationPreviewSecondaryIdentifier: 'text-[11.5px] text-muted-foreground',
		organizationListCreateOrganizationActionButton:
			'border border-border bg-background hover:bg-muted text-foreground rounded-lg text-[13px] font-medium transition-colors',
		formFieldLabel: 'text-[13px] font-medium text-foreground mb-1',
		formFieldInput:
			'border border-border bg-background rounded-lg h-9 px-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/20 transition-colors outline-none',
		formButtonPrimary:
			'bg-primary hover:bg-primary/90 text-primary-foreground rounded-lg h-9 text-sm font-medium tracking-tight transition-colors',
	},
};

/**
 * Mandatory organization onboarding gate rendered when an authenticated user
 * has no active Clerk organization selected.
 */
export default function OrganizationGate() {
	return (
		<div className="flex min-h-screen w-full flex-col items-center justify-center overflow-y-auto bg-background px-5 py-12">
			<div className="w-full max-w-[460px] space-y-6 animate-fade-up">
				{/* Brand mark & required badge */}
				<div className="flex flex-col items-center text-center space-y-3.5">
					<div className="flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-card text-primary shadow-xs">
						<Logo className="w-5 h-5" />
					</div>

					<div className="inline-flex items-center gap-1.5 rounded-full border border-primary-border bg-primary-subtle px-3 py-1">
						<Building2 className="h-3 w-3 text-primary" />
						<span className="text-[11px] font-medium tracking-wide text-primary">
							Organization Required
						</span>
					</div>

					<div className="space-y-2">
						<h1 className="font-heading text-[28px] sm:text-[30px] font-normal leading-tight tracking-tight text-foreground">
							Select or create an organization to continue
						</h1>
						<p className="text-[13.5px] leading-relaxed text-muted-foreground max-w-md mx-auto">
							Keystone by Asynx scopes every conversation, PGVector document
							index, and AI provider configuration to an active organization
							boundary.
						</p>
					</div>
				</div>

				{/* Clerk Organization switcher / creator */}
				<OrganizationList
					hidePersonal
					afterSelectOrganizationUrl="/workspace"
					afterCreateOrganizationUrl="/workspace"
					appearance={orgListAppearance}
				/>

				{/* 3-point trust micro-strip */}
				<div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
					{TRUST_POINTS.map(({ icon: Icon, label }) => (
						<div
							key={label}
							className="flex items-center justify-center gap-1.5 rounded-lg border border-border bg-card/60 px-2.5 py-2 text-[11px] font-medium text-muted-foreground"
						>
							<Icon className="h-3.5 w-3.5 text-primary shrink-0" />
							<span className="truncate">{label}</span>
						</div>
					))}
				</div>
			</div>
		</div>
	);
}
