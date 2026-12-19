'use client';

import { motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import React, { useEffect, useState } from 'react';
import Logo from '@/src/components/ui/logo';
import { ThemeToggle } from '@/src/components/ui/themeToggle';
import { useHydratedReducedMotion } from '@/src/features/landing/hooks/useHydratedReducedMotion';
import { useI18n } from '@/src/i18n/I18nProvider';
import { LanguageSwitcher } from '@/src/i18n/LanguageSwitcher';
import { cn } from '@/src/lib/utils';
import { AuthWorkspaceDiorama } from './AuthWorkspaceDiorama';

const AuthWrapper = ({ children }: { children: React.ReactNode }) => {
	const { t } = useI18n();
	const shouldReduceMotion = useHydratedReducedMotion();
	const [activeIndex, setActiveIndex] = useState(0);
	const [isPaused, setIsPaused] = useState(false);

	const previews = t.auth.previews;
	const activePreview = previews[activeIndex] ?? previews[0];

	useEffect(() => {
		if (shouldReduceMotion || isPaused || previews.length <= 1) return;
		const timer = window.setInterval(() => {
			setActiveIndex((prev) => (prev + 1) % previews.length);
		}, 5500);
		return () => window.clearInterval(timer);
	}, [shouldReduceMotion, isPaused, previews.length]);

	return (
		<div className="relative flex min-h-screen flex-col justify-center bg-background px-6 py-20">
			{/* Top Bar: Back Link + Language / Theme Controls */}
			<div className="absolute inset-x-0 top-0 mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
				<Link
					href="/"
					className="inline-flex items-center gap-1.5 text-[12px] text-muted-foreground hover:text-foreground transition-colors"
				>
					<ArrowLeft className="h-3.5 w-3.5 rtl:scale-x-[-1]" />
					<span>{t.auth.backLabel}</span>
				</Link>

				<div className="flex items-center gap-2">
					<LanguageSwitcher align="end" />
					<ThemeToggle side="bottom" />
				</div>
			</div>

			{/* Calm 2-Column Centered Showcase Layout */}
			<div className="mx-auto grid w-full max-w-5xl grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-14">
				{/* Left Column — Clerk Auth Surface */}
				<motion.div
					initial={{ opacity: 0, y: 8 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
					className="mx-auto w-full max-w-[390px] space-y-6 lg:col-span-5"
				>
					<div className="flex flex-col items-center text-center gap-1.5">
						<div className="flex items-center gap-2">
							<Logo className="w-6 h-6 text-primary" />
							<span className="text-[16px] font-semibold tracking-tight text-foreground">
								Keystone
							</span>
							<span className="text-[12px] text-muted-foreground">
								{t.auth.byAsynx}
							</span>
						</div>
						<p className="text-[12.5px] text-muted-foreground">
							{t.auth.subtitle}
						</p>
					</div>

					{children}

					<p className="text-center text-[12px] text-muted-foreground">
						{t.auth.evaluatingPrompt}{' '}
						<Link
							href="/contact"
							className="inline-flex items-center gap-1 font-medium text-primary hover:underline underline-offset-4"
						>
							<span>{t.auth.requestDemoCta}</span>
							<ArrowRight className="h-3 w-3 rtl:scale-x-[-1]" />
						</Link>
					</p>
				</motion.div>

				{/* Right Column — Interactive Coded Workspace Diorama (No Static Screenshots) */}
				<div
					className="hidden lg:flex lg:col-span-7 flex-col gap-4"
					onMouseEnter={() => setIsPaused(true)}
					onMouseLeave={() => setIsPaused(false)}
				>
					<AuthWorkspaceDiorama
						t={t}
						activeId={activePreview.id}
						activeTag={activePreview.tag}
						activeCaption={activePreview.caption}
						shouldReduceMotion={Boolean(shouldReduceMotion)}
					/>

					{/* Crisp 1-Line Caption Pill + 3 Dot Indicators */}
					<div className="flex items-center justify-between gap-4 px-1">
						<div className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-[12px] font-medium text-foreground shadow-xs">
							<ShieldCheck className="h-3.5 w-3.5 text-primary shrink-0" />
							<span>{activePreview.caption}</span>
						</div>

						<div className="flex items-center gap-2">
							{previews.map((item, idx) => {
								const isActive = idx === activeIndex;
								return (
									<button
										key={item.id}
										type="button"
										onClick={() => setActiveIndex(idx)}
										aria-label={item.caption}
										aria-pressed={isActive}
										className={cn(
											'h-2 rounded-full transition-all cursor-pointer',
											isActive
												? 'w-6 bg-primary'
												: 'w-2 bg-foreground/20 hover:bg-foreground/40',
										)}
									/>
								);
							})}
						</div>
					</div>

					<p className="px-1 font-mono text-[11px] text-muted-foreground">
						{t.auth.complianceLine}
					</p>
				</div>
			</div>
		</div>
	);
};

export default AuthWrapper;
