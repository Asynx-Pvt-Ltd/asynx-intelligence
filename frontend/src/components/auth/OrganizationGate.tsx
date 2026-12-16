'use client';

import { OrganizationList } from '@clerk/nextjs';
import { motion } from 'framer-motion';
import Logo from '@/src/components/ui/logo';

const orgListAppearance = {
	variables: {
		borderRadius: '10px',
		fontFamily: 'Inter, ui-sans-serif, system-ui, sans-serif',
		fontSize: '14px',
	},
	elements: {
		rootBox: 'w-full flex justify-center',
		cardBox:
			'w-full shadow-none border border-border/60 rounded-2xl bg-card/85 overflow-hidden',
		card: 'shadow-none bg-card/85 p-5 w-full',
		headerTitle: 'text-[15px] font-semibold text-foreground tracking-tight',
		headerSubtitle: 'text-[12.5px] text-muted-foreground',
		organizationPreviewMainIdentifier:
			'text-[13.5px] font-medium text-foreground',
		organizationPreviewSecondaryIdentifier:
			'text-[11.5px] text-muted-foreground',
		organizationListCreateOrganizationActionButton:
			'border border-border/70 bg-background hover:bg-muted text-foreground rounded-lg text-[13px] font-medium transition-colors',
		formFieldLabel: 'text-[13px] font-medium text-foreground mb-1',
		formFieldInput:
			'border border-border/70 bg-background rounded-lg h-9 px-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/20 transition-colors outline-none',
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
		<div className="flex min-h-screen w-full flex-col items-center justify-center overflow-y-auto bg-background px-5 py-14">
			<motion.div
				initial={{ opacity: 0, y: 10 }}
				animate={{ opacity: 1, y: 0 }}
				transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
				className="w-full max-w-[440px] space-y-8"
			>
				<div className="flex flex-col items-center text-center space-y-3">
					<div className="flex items-center justify-center text-primary">
						<Logo className="w-6 h-6" />
					</div>

					<div className="space-y-2">
						<h1 className="font-heading text-3xl sm:text-[34px] font-normal leading-tight tracking-tight text-foreground">
							Choose an organization
						</h1>
						<p className="text-[13.5px] text-muted-foreground/85">
							Threads, documents, and keys stay isolated per workspace.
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
			</motion.div>
		</div>
	);
}
