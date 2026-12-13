'use client';

import { ArrowRight } from 'lucide-react';
import Link from 'next/link';

interface LandingFooterProps {
	onNavigateSection: (sectionId: string) => void;
}

export default function LandingFooter({
	onNavigateSection,
}: LandingFooterProps) {
	const year = new Date().getFullYear();

	return (
		<footer>
			{/* Chapter 06 — Closing Monograph & Evaluation Invitation */}
			<section className="mx-auto max-w-[1400px] px-5 py-24 sm:px-8 lg:px-12 lg:py-32">
				<div className="max-w-3xl">
					<p className="font-mono text-[11px] tracking-[0.2em] uppercase text-[#1D4ED8] dark:text-[#4F83FF]">
						04 / EVALUATE KEYSTONE
					</p>
					<h2 className="mt-4 font-serif text-4xl sm:text-5xl lg:text-[3.5rem] font-normal leading-[1.08] tracking-[-0.025em] text-[#141413] dark:text-[#F2F4F7]">
						Put the architecture under real load.
					</h2>
					<p className="mt-5 max-w-2xl text-[16px] leading-[1.7] text-[#141413]/75 dark:text-white/75">
						Create an organization workspace in under a minute. Evaluate frontier
						and self-hosted models side by side, upload an internal PDF to inspect
						org-scoped PGVector retrieval, or connect your own Fernet-encrypted
						BYOK credentials.
					</p>

					<div className="mt-9 flex flex-wrap items-center gap-4">
						<Link
							href="/sign-up"
							className="inline-flex h-11 items-center gap-2 rounded-[2px] bg-[#141413] px-6 text-[13px] font-medium tracking-wide text-[#F7F5F0] hover:bg-[#1D4ED8] dark:bg-[#4F83FF] dark:text-white dark:hover:bg-[#3B6FE8] transition-colors"
						>
							<span>Start Evaluating</span>
							<ArrowRight className="h-4 w-4" />
						</Link>
						<Link
							href="/sign-in"
							className="inline-flex h-11 items-center border border-[#141413]/25 px-6 text-[13px] font-medium tracking-wide text-[#141413] hover:border-[#141413] dark:border-white/25 dark:text-white dark:hover:border-white transition-colors rounded-[2px]"
						>
							Sign In to Workspace
						</Link>
					</div>
				</div>
			</section>

			{/* Hairline 4-Column Colophon */}
			<div className="border-t border-[#141413]/12 dark:border-white/10">
				<div className="mx-auto grid max-w-[1400px] grid-cols-1 gap-8 px-5 py-10 sm:grid-cols-2 lg:grid-cols-4 sm:px-8 lg:px-12">
					<div className="space-y-1.5">
						<p className="font-serif text-[15px] tracking-[0.14em] uppercase text-[#141413] dark:text-white">
							Keystone
						</p>
						<p className="text-[12.5px] text-[#141413]/65 dark:text-white/60">
							Enterprise AI Workspace engineered by Asynx Engineering.
						</p>
						<p className="font-mono text-[11px] text-[#141413]/45 dark:text-white/40">
							© {year} Asynx Engineering ·{' '}
							<a
								href="https://asynx.in"
								target="_blank"
								rel="noopener noreferrer"
								className="hover:underline underline-offset-4"
							>
								asynx.in
							</a>
						</p>
					</div>

					<div className="space-y-2 text-[12.5px]">
						<p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-[#141413]/45 dark:text-white/45">
							Architecture
						</p>
						<div className="flex flex-col items-start gap-1.5 text-[#141413]/75 dark:text-white/75">
							<button
								type="button"
								onClick={() => onNavigateSection('#meaning')}
								className="hover:text-[#1D4ED8] dark:hover:text-[#6E9BFF] cursor-pointer"
							>
								The Meaning
							</button>
							<button
								type="button"
								onClick={() => onNavigateSection('#live-trace')}
								className="hover:text-[#1D4ED8] dark:hover:text-[#6E9BFF] cursor-pointer"
							>
								Live Trace
							</button>
							<button
								type="button"
								onClick={() => onNavigateSection('#architecture')}
								className="hover:text-[#1D4ED8] dark:hover:text-[#6E9BFF] cursor-pointer"
							>
								Structural Guarantees
							</button>
						</div>
					</div>

					<div className="space-y-2 text-[12.5px]">
						<p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-[#141413]/45 dark:text-white/45">
							Workspace Access
						</p>
						<div className="flex flex-col items-start gap-1.5 text-[#141413]/75 dark:text-white/75">
							<Link
								href="/sign-in"
								className="hover:text-[#1D4ED8] dark:hover:text-[#6E9BFF]"
							>
								Sign In
							</Link>
							<Link
								href="/sign-up"
								className="hover:text-[#1D4ED8] dark:hover:text-[#6E9BFF]"
							>
								Create Organization Workspace
							</Link>
						</div>
					</div>

					<div className="space-y-2 text-[12.5px]">
						<p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-[#141413]/45 dark:text-white/45">
							System Invariants
						</p>
						<p className="font-mono text-[11.5px] leading-relaxed text-[#141413]/65 dark:text-white/60">
							OpenAI · Anthropic · xAI · MLX / vLLM · PGVector · Clerk Orgs ·
							Fernet BYOK
						</p>
					</div>
				</div>
			</div>
		</footer>
	);
}
