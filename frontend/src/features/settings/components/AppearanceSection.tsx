'use client';

import { motion } from 'framer-motion';
import {
	Check,
	Database,
	Keyboard,
	KeyRound,
	Monitor,
	Moon,
	Palette,
	Server,
	ShieldCheck,
	Sun,
	Cpu,
	User,
} from 'lucide-react';
import { KEYBOARD_SHORTCUTS } from '@/src/constants/shortcuts.constants';
import {
	THEME_OPTIONS,
	type ThemeMode,
} from '@/src/constants/theme.constants';
import { useThemePreference } from '@/src/hooks/useThemePreference';
import { cn } from '@/src/lib/utils';
import { Card, SectionHeader } from './SettingsPrimitives';

export type SettingsTabId =
	| 'account'
	| 'appearance'
	| 'default-model'
	| 'shortcuts'
	| 'execution-tier'
	| 'openai'
	| 'anthropic'
	| 'xai'
	| 'custom-endpoints'
	| 'embeddings';

export interface NavTabItem {
	id: SettingsTabId;
	label: string;
	icon: typeof User;
	requiresAdmin?: boolean;
}

export const WORKSPACE_TABS: readonly NavTabItem[] = [
	{ id: 'account', label: 'General', icon: User },
	{ id: 'appearance', label: 'Appearance', icon: Palette },
	{ id: 'default-model', label: 'Default Model', icon: Cpu },
	{ id: 'shortcuts', label: 'Shortcuts', icon: Keyboard },
];

export const AI_PROVIDER_TABS: readonly NavTabItem[] = [
	{ id: 'execution-tier', label: 'Execution Tier', icon: ShieldCheck },
	{ id: 'openai', label: 'OpenAI', icon: KeyRound, requiresAdmin: true },
	{ id: 'anthropic', label: 'Anthropic', icon: KeyRound, requiresAdmin: true },
	{ id: 'xai', label: 'xAI', icon: KeyRound, requiresAdmin: true },
	{
		id: 'custom-endpoints',
		label: 'Custom Endpoints',
		icon: Server,
		requiresAdmin: true,
	},
	{
		id: 'embeddings',
		label: 'Embeddings',
		icon: Database,
		requiresAdmin: true,
	},
];

export const ALL_TABS: readonly NavTabItem[] = [
	...WORKSPACE_TABS,
	...AI_PROVIDER_TABS,
];

const HASH_TO_TAB: Record<string, SettingsTabId> = {
	'ai-providers': 'execution-tier',
	'execution-tier': 'execution-tier',
	openai: 'openai',
	anthropic: 'anthropic',
	xai: 'xai',
	'custom-endpoints': 'custom-endpoints',
	embeddings: 'embeddings',
	'default-model': 'default-model',
	appearance: 'appearance',
	shortcuts: 'shortcuts',
	account: 'account',
};

export function resolveSettingsTabFromHash(hash: string): SettingsTabId | null {
	const normalized = hash.replace(/^#/, '').trim().toLowerCase();
	return HASH_TO_TAB[normalized] ?? null;
}

export function isProviderSettingsTab(tab: SettingsTabId): boolean {
	return (
		tab === 'execution-tier' ||
		tab === 'openai' ||
		tab === 'anthropic' ||
		tab === 'xai' ||
		tab === 'custom-endpoints' ||
		tab === 'embeddings'
	);
}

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

export function AppearanceSection() {
	const { mounted, themeMode, resolvedMode, setThemeMode } =
		useThemePreference();

	return (
		<section>
			<SectionHeader
				title="Appearance"
				description="Theme preference"
			/>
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
							title={modeLabel ? `${shortLabel} (${modeLabel})` : shortLabel}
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
	);
}

export function ShortcutsSection() {
	return (
		<section>
			<SectionHeader
				title="Keyboard shortcuts"
				description="Keyboard navigation"
			/>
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
	);
}
