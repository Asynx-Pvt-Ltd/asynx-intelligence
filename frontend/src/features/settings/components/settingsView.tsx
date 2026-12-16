'use client';

import { motion } from 'framer-motion';
import { Check, Monitor, Moon, Sun } from 'lucide-react';
import { KEYBOARD_SHORTCUTS } from '@/src/constants/shortcuts.constants';
import {
	THEME_OPTIONS,
	type ThemeMode,
} from '@/src/constants/theme.constants';
import { useThemePreference } from '@/src/hooks/useThemePreference';
import { cn } from '@/src/lib/utils';
import AccountSection from './AccountSection';
import DefaultModelSection from './DefaultModelSection';
import OrgAiProvidersSection from './OrgAiProvidersSection';
import { Card, SectionHeader } from './SettingsPrimitives';

const THEME_ICONS: Record<ThemeMode, typeof Sun> = {
	light: Sun,
	dark: Moon,
	system: Monitor,
};

function ThemeSwatch({ mode }: { mode: ThemeMode }) {
	if (mode === 'light') {
		return (
			<span
				aria-hidden
				className="flex h-7 w-11 items-center justify-center rounded-lg border border-[#e4e2dc] bg-[#faf9f7] shadow-xs"
			>
				<span className="h-2 w-2 rounded-full bg-[#1d4ed8]" />
			</span>
		);
	}
	if (mode === 'dark') {
		return (
			<span
				aria-hidden
				className="flex h-7 w-11 items-center justify-center rounded-lg border border-[#232934] bg-[#0c0e12] shadow-xs"
			>
				<span className="h-2 w-2 rounded-full bg-[#4f83ff]" />
			</span>
		);
	}
	return (
		<span
			aria-hidden
			className="relative flex h-7 w-11 overflow-hidden rounded-lg border border-border/70 shadow-xs"
		>
			<span className="h-full w-1/2 bg-[#faf9f7]" />
			<span className="h-full w-1/2 bg-[#0c0e12]" />
		</span>
	);
}

export default function SettingsView() {
	const { mounted, themeMode, resolvedMode, setThemeMode } =
		useThemePreference();

	return (
		<div className="flex h-full flex-col overflow-y-auto bg-chat-screen scrollbar-thin">
			{/* Page header */}
			<div className="sticky top-0 z-10 border-b border-border/60 bg-background/85 backdrop-blur-md px-5 sm:px-8 py-4">
				<div className="mx-auto max-w-2xl flex items-baseline gap-2.5">
					<h1 className="text-[15px] font-semibold tracking-tight text-foreground">
						Settings
					</h1>
					<span className="text-[12px] text-muted-foreground/75">
						Workspace preferences
					</span>
				</div>
			</div>

			<div className="mx-auto w-full max-w-2xl px-5 sm:px-8 py-10 space-y-10">
				<AccountSection />

				<OrgAiProvidersSection />

				{/* Appearance */}
				<section>
					<SectionHeader title="Appearance" />
					<div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
						{THEME_OPTIONS.map(({ value, shortLabel }) => {
							const Icon = THEME_ICONS[value];
							const active = mounted && themeMode === value;
							const modeLabel =
								value === 'system' && mounted ? resolvedMode : null;
							return (
								<motion.button
									key={value}
									type="button"
									whileHover={{ y: -1.5 }}
									whileTap={{ scale: 0.98 }}
									transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
									onClick={() => setThemeMode(value)}
									aria-pressed={active}
									title={
										modeLabel ? `${shortLabel} (${modeLabel})` : shortLabel
									}
									className={cn(
										'relative flex items-center gap-3 rounded-2xl border px-4 py-3.5 cursor-pointer text-left',
										'transition-colors duration-150',
										active
											? 'border-primary/70 bg-primary-subtle/70 text-primary'
											: 'border-border/60 bg-card/60 text-muted-foreground hover:border-border hover:bg-card hover:text-foreground',
									)}
								>
									<ThemeSwatch mode={value} />
									<div className="min-w-0 flex-1">
										<div className="flex items-center gap-1.5">
											<Icon className="h-3.5 w-3.5 shrink-0 opacity-75" />
											<span className="text-[12.5px] font-medium text-foreground">
												{shortLabel}
											</span>
										</div>
										{modeLabel && (
											<span className="block mt-0.5 text-[10.5px] capitalize text-muted-foreground/75">
												{modeLabel}
											</span>
										)}
									</div>
									{active && (
										<span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-primary">
											<Check className="h-2.5 w-2.5 text-primary-foreground" />
										</span>
									)}
								</motion.button>
							);
						})}
					</div>
				</section>

				<DefaultModelSection />

				{/* Keyboard shortcuts */}
				<section>
					<SectionHeader title="Keyboard shortcuts" />
					<Card>
						<div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2.5 px-5 py-4">
							{KEYBOARD_SHORTCUTS.map(({ keys, description }) => (
								<div
									key={description}
									className="flex items-center justify-between gap-3 py-1"
								>
									<span className="truncate text-[12.5px] text-muted-foreground">
										{description}
									</span>
									<div className="flex items-center gap-1 shrink-0">
										{keys.map((key) => (
											<kbd
												key={key}
												className={cn(
													'inline-flex h-6 min-w-[1.5rem] items-center justify-center rounded-md px-1.5',
													'border border-border/70 bg-muted/70',
													'text-[10.5px] font-mono font-medium text-foreground/85',
												)}
											>
												{key}
											</kbd>
										))}
									</div>
								</div>
							))}
						</div>
					</Card>
				</section>

				{/* Minimal footer */}
				<footer className="flex items-center justify-between border-t border-border/50 pt-6 text-[12px] text-muted-foreground/70">
					<span>Keystone · v1.0.0</span>
					<a
						href="https://asynx.in"
						target="_blank"
						rel="noopener noreferrer"
						className="hover:text-foreground transition-colors"
					>
						Asynx
					</a>
				</footer>
			</div>
		</div>
	);
}
