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
			{/* ── Left panel — brand (always dark, independent of app theme) ── */}
			<div className="hidden lg:flex lg:w-[52%] shrink-0 flex-col justify-between bg-slate-950 px-12 py-10">
				{/* Logo */}
				<div className="flex items-center gap-2.5">
					<div className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-800 bg-slate-900 text-[#2563ff]">
						<Logo className="w-4 h-4" />
					</div>
					<span className="text-[13px] font-semibold tracking-tight text-slate-100">
						Vela
					</span>
					<span className="text-[11px] text-slate-500">by Asynx Engineering</span>
				</div>

				{/* Hero */}
				<div className="space-y-10 max-w-sm">
					<div className="space-y-4">
						<div className="inline-flex items-center gap-2 rounded-full border border-slate-800 bg-slate-900 px-3 py-1">
							<span className="h-1.5 w-1.5 rounded-full bg-[#2563ff]" />
							<span className="text-[11px] font-medium tracking-wide text-slate-400">
								Enterprise AI Assistant
							</span>
						</div>

						<div>
							<h1 className="text-[28px] font-semibold leading-snug tracking-tight text-slate-100">
								Your team&apos;s AI,
								<br />
								built for real work.
							</h1>
							<p className="mt-2 text-[11px] tracking-widest text-slate-600 uppercase font-medium">
								Vela &mdash; Latin for &ldquo;sail&rdquo;
							</p>
						</div>

						<p className="text-[14px] leading-relaxed text-slate-400">
							Vela reasons over your documents, drafts communications, and
							answers questions — all within your organization&apos;s context.
						</p>
					</div>

					<div className="space-y-5">
						{FEATURES.map(({ icon: Icon, title, description }) => (
							<div key={title} className="flex items-start gap-3.5">
								<div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-slate-800 bg-slate-900 text-[#2563ff]">
									<Icon className="h-3.5 w-3.5" />
								</div>
								<div>
									<p className="text-[13px] font-medium text-slate-200">
										{title}
									</p>
									<p className="mt-0.5 text-[12px] leading-relaxed text-slate-400">
										{description}
									</p>
								</div>
							</div>
						))}
					</div>
				</div>

				{/* Footer */}
				<p className="text-[11px] text-slate-600">
					© 2025 Asynx Engineering ·{' '}
					<a
						href="https://asynx.in"
						target="_blank"
						rel="noopener noreferrer"
						className="hover:text-slate-400 transition-colors duration-150"
					>
						asynx.in
					</a>
				</p>
			</div>

			{/* ── Right panel — auth form ───────────────────────────── */}
			<div className="flex flex-1 flex-col items-center justify-center bg-background px-6 py-12">
				{/* Mobile-only logo */}
				<div className="mb-8 flex items-center gap-2 lg:hidden">
					<div className="flex h-7 w-7 items-center justify-center rounded-lg border border-border bg-card text-primary">
						<Logo className="w-4 h-4" />
					</div>
					<span className="text-[13px] font-semibold text-foreground">
						Vela
					</span>
				</div>

				<div className="w-full max-w-[380px]">{children}</div>
			</div>
		</div>
	);
};

export default AuthWrapper;
