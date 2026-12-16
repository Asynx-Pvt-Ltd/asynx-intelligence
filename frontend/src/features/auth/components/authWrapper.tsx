import Logo from '@/src/components/ui/logo';
import {
	ArrowLeft,
	ArrowUpRight,
	Cpu,
	Eye,
	FileSearch,
	ShieldCheck,
} from 'lucide-react';
import Link from 'next/link';
import React from 'react';

const PILLARS = [
	{
		icon: Cpu,
		title: 'Multi-Provider Orchestration',
		description:
			'Switch seamlessly between OpenAI (GPT-5.1, GPT-5 Mini) and Anthropic (Claude Sonnet 4.5) over a unified streaming pipeline.',
	},
	{
		icon: FileSearch,
		title: 'Organization-Scoped Document RAG',
		description:
			'Upload PDFs up to 25 MB with configurable quality/speed parsing and PGVector semantic retrieval isolated per organization and thread.',
	},
	{
		icon: Eye,
		title: 'Transparent Reasoning Stream',
		description:
			'Inspect live model thought processes alongside structured Markdown and syntax-highlighted technical output.',
	},
	{
		icon: ShieldCheck,
		title: 'Multi-Tenant Isolation',
		description:
			'Clerk Organizations and server-side BFF validation enforce strict workspace and conversation boundaries on every request.',
	},
];

const ARCHITECTURE_TAGS = [
	'Org-Isolated PGVector',
	'Clerk Multi-Tenant Auth',
	'Unified SSE Streaming',
	'OpenAI + Anthropic',
];

const AuthWrapper = ({ children }: { children: React.ReactNode }) => {
	const year = new Date().getFullYear();

	return (
		<div className="flex min-h-screen bg-background">
			{/* ── Left panel — Executive B2B Portfolio Showcase (Obsidian) ── */}
			<div className="hidden lg:flex lg:w-[54%] shrink-0 flex-col justify-between bg-[#0C0E12] text-[#F2F4F7] border-r border-white/[0.06] px-12 py-10">
				{/* Brand lockup */}
				<div className="flex items-center justify-between">
					<div className="flex items-center gap-3">
						<div className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-[#13161C] text-[#4F83FF]">
							<Logo className="w-5 h-5" />
						</div>
						<div className="flex items-baseline gap-2">
							<span className="text-[14px] font-semibold tracking-tight text-white">
								Keystone
							</span>
							<span className="text-[12px] text-[#949BA8]">
								by Asynx Engineering
							</span>
						</div>
					</div>

					<a
						href="https://asynx.in"
						target="_blank"
						rel="noopener noreferrer"
						className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-[#13161C] px-3 py-1 text-[11px] font-medium text-[#949BA8] hover:text-white hover:border-white/20 transition-colors"
					>
						<span>asynx.in</span>
						<ArrowUpRight className="h-3 w-3" />
					</a>
				</div>

				{/* Center editorial narrative + illustrative pipeline card + pillars */}
				<div className="my-auto py-8 space-y-8 max-w-[540px]">
					<div className="space-y-4">
						<div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-[#13161C] px-3 py-1">
							<span className="h-1.5 w-1.5 rounded-full bg-[#4F83FF]" />
							<span className="text-[11px] font-medium tracking-wide text-[#C3C9D4]">
								Enterprise AI Workspace
							</span>
						</div>

						<h1 className="font-heading text-[36px] font-normal leading-[1.15] tracking-tight text-white">
							Multi-model intelligence, scoped to your organization.
						</h1>

						<p className="text-[14.5px] leading-relaxed text-[#949BA8]">
							Query frontier reasoning models and organization-isolated PDF knowledge
							bases in one unified workspace—engineered by Asynx Engineering.
						</p>
					</div>

					{/* Illustrative Architecture Preview Card */}
					<div className="rounded-xl border border-white/[0.08] bg-[#13161C] p-4 shadow-lg space-y-3">
						<div className="flex items-center justify-between gap-2">
							<span className="inline-flex items-center gap-1.5 rounded-md border border-[#4F83FF]/25 bg-[#4F83FF]/10 px-2 py-0.5 font-mono text-[10.5px] text-[#8BB0FF]">
								<span className="h-1.5 w-1.5 rounded-full bg-[#4F83FF]" />
								Live Pipeline · SSE Stream
							</span>
							<span className="font-mono text-[10.5px] text-[#8E96A4]">
								requireTenantAuth()
							</span>
						</div>

						<div className="flex flex-wrap items-center gap-2 text-[11.5px] text-[#C3C9D4]">
							<span className="rounded-md border border-white/[0.07] bg-[#0C0E12] px-2.5 py-1">
								Model: <strong className="font-medium text-white">Claude Sonnet 4.5</strong>
							</span>
							<span className="rounded-md border border-white/[0.07] bg-[#0C0E12] px-2.5 py-1">
								Context: <strong className="font-medium text-white">PGVector (Org-Scoped PDF)</strong>
							</span>
						</div>

						<div className="rounded-lg border border-white/[0.06] bg-[#0C0E12]/70 px-3 py-2 font-mono text-[11px] text-[#949BA8]">
							Custody disclosure · Workspaces start in Platform Evaluation Sandbox
							and lock cleanly to Org BYOK or Private Endpoints once verified.
						</div>
					</div>

					{/* 4 Verifiable Architecture Pillars (2x2) */}
					<div className="grid grid-cols-2 gap-x-6 gap-y-5 pt-1">
						{PILLARS.map(({ icon: Icon, title, description }) => (
							<div key={title} className="space-y-1.5">
								<div className="flex items-center gap-2">
									<div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-white/10 bg-[#13161C] text-[#4F83FF]">
										<Icon className="h-3.5 w-3.5" />
									</div>
									<p className="text-[12.5px] font-semibold text-white leading-tight">
										{title}
									</p>
								</div>
								<p className="text-[11.5px] leading-relaxed text-[#949BA8]">
									{description}
								</p>
							</div>
						))}
					</div>
				</div>

				{/* Architectural tag strip + Footer */}
				<div className="space-y-4">
					<div className="flex flex-wrap gap-1.5">
						{ARCHITECTURE_TAGS.map((tag) => (
							<span
								key={tag}
								className="rounded-md border border-white/[0.07] bg-[#13161C] px-2.5 py-1 font-mono text-[10.5px] text-[#8E96A4]"
							>
								{tag}
							</span>
						))}
					</div>

					<p className="text-[11.5px] text-[#8E96A4]">
						© {year} Asynx Engineering ·{' '}
						<a
							href="https://asynx.in"
							target="_blank"
							rel="noopener noreferrer"
							className="hover:text-[#C3C9D4] transition-colors duration-150"
						>
							asynx.in
						</a>
					</p>
				</div>
			</div>

			{/* ── Right panel — Clean Auth Surface ──────────────────── */}
			<div className="flex flex-1 flex-col items-center justify-center bg-background px-6 py-10">
				{/* Mobile-only summary header */}
				<div className="mb-8 flex flex-col items-center text-center gap-2 lg:hidden max-w-sm">
					<div className="flex items-center gap-2.5">
						<div className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-card text-primary shadow-xs">
							<Logo className="w-4 h-4" />
						</div>
						<span className="text-[15px] font-semibold tracking-tight text-foreground">
							Keystone by Asynx
						</span>
					</div>
					<p className="text-[12.5px] text-muted-foreground leading-relaxed">
						Multi-model AI &amp; organization-scoped PDF intelligence.
					</p>
				</div>

				<div className="w-full max-w-[390px] space-y-6">
					{children}

					<div className="border-t border-border pt-4 text-center space-y-2.5">
						<p className="text-[12.5px] text-muted-foreground">
							Evaluating Keystone for your team?{' '}
							<a
								href="https://asynx.in"
								target="_blank"
								rel="noopener noreferrer"
								className="font-medium text-primary hover:underline underline-offset-4"
							>
								Request sandbox access →
							</a>
						</p>
						<Link
							href="/"
							className="inline-flex items-center gap-1.5 text-[12px] text-muted-foreground hover:text-foreground transition-colors"
						>
							<ArrowLeft className="h-3 w-3" />
							<span>Back to Keystone overview</span>
						</Link>
					</div>
				</div>
			</div>
		</div>
	);
};

export default AuthWrapper;
