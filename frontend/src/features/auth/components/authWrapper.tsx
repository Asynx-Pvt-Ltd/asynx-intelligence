import Logo from '@/src/components/ui/logo';
import { FileText, Shield, Zap } from 'lucide-react';
import React from 'react';

const FEATURES = [
	{
		icon: Zap,
		title: 'Instant answers',
		description:
			'Get accurate responses from your knowledge base in seconds, not hours.',
	},
	{
		icon: FileText,
		title: 'Document intelligence',
		description:
			'Upload PDFs and reports — Vela reads, reasons, and extracts insights automatically.',
	},
	{
		icon: Shield,
		title: 'Enterprise-grade security',
		description:
			'Your data stays private. We never train on your conversations or documents.',
	},
];

const AuthWrapper = ({ children }: { children: React.ReactNode }) => {
	return (
		<div className="flex min-h-screen">
			{/* ── Left panel — brand ────────────────────────────────── */}
			<div className="hidden lg:flex lg:w-[52%] shrink-0 flex-col justify-between bg-sidebar px-12 py-10">
				{/* Logo */}
				<div className="flex items-center gap-2.5">
					<div className="flex h-8 w-8 items-center justify-center rounded-lg border border-sidebar-border bg-sidebar-accent">
						<Logo imageStyles="w-4 h-4 object-contain" />
					</div>
					<span className="text-[13px] font-semibold tracking-tight text-sidebar-foreground-active">
						Asynx Intelligence
					</span>
				</div>

				{/* Hero */}
				<div className="space-y-10 max-w-sm">
					<div className="space-y-4">
						<div className="inline-flex items-center gap-2 rounded-full border border-sidebar-border bg-sidebar-accent px-3 py-1">
							<span className="h-1.5 w-1.5 rounded-full bg-sidebar-primary" />
							<span className="text-[11px] font-medium tracking-wide text-sidebar-foreground">
								Enterprise AI Assistant
							</span>
						</div>

						<div>
							<h1 className="text-[28px] font-semibold leading-snug tracking-tight text-sidebar-foreground-active">
								Your team's AI,
								<br />
								built for real work.
							</h1>
							<p className="mt-2 text-[11px] tracking-widest text-sidebar-foreground/30 uppercase font-medium">
								Vela &mdash; Latin for &ldquo;sail&rdquo;
							</p>
						</div>

						<p className="text-[14px] leading-relaxed text-sidebar-foreground">
							Vela reasons over your documents, drafts communications, and
							answers questions — all within your organization's context.
						</p>
					</div>

					<div className="space-y-5">
						{FEATURES.map(({ icon: Icon, title, description }) => (
							<div key={title} className="flex items-start gap-3.5">
								<div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-sidebar-border bg-sidebar-accent">
									<Icon className="h-3.5 w-3.5 text-sidebar-primary" />
								</div>
								<div>
									<p className="text-[13px] font-medium text-sidebar-foreground-active">
										{title}
									</p>
									<p className="mt-0.5 text-[12px] leading-relaxed text-sidebar-foreground">
										{description}
									</p>
								</div>
							</div>
						))}
					</div>
				</div>

				{/* Footer */}
				<p className="text-[11px] text-sidebar-foreground/35">
					© 2025 Asynx Engineering ·{' '}
					<a
						href="https://asynx.in"
						target="_blank"
						rel="noopener noreferrer"
						className="hover:text-sidebar-foreground/60 transition-colors"
					>
						asynx.in
					</a>
				</p>
			</div>

			{/* ── Right panel — auth form ───────────────────────────── */}
			<div className="flex flex-1 flex-col items-center justify-center bg-background px-6 py-12">
				{/* Mobile-only logo */}
				<div className="mb-8 flex items-center gap-2 lg:hidden">
					<div className="flex h-7 w-7 items-center justify-center rounded-lg border border-border bg-card">
						<Logo imageStyles="w-4 h-4 object-contain" />
					</div>
					<span className="text-[13px] font-semibold text-foreground">
						Asynx Intelligence
					</span>
				</div>

				<div className="w-full max-w-[380px]">{children}</div>
			</div>
		</div>
	);
};

export default AuthWrapper;
