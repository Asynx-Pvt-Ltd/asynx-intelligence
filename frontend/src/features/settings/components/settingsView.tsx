'use client';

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
import { Card, Row, SectionHeader } from './SettingsPrimitives';

const THEME_ICONS: Record<ThemeMode, typeof Sun> = {
	light: Sun,
	dark: Moon,
	system: Monitor,
};

export default function SettingsView() {
	const { mounted, themeMode, resolvedMode, setThemeMode } =
		useThemePreference();

	return (
		<div className="flex h-full flex-col overflow-y-auto bg-chat-screen scrollbar-thin">
			{/* Page header */}
			<div className="sticky top-0 z-10 border-b border-border bg-background/90 backdrop-blur-md px-5 sm:px-6 py-4">
				<div className="mx-auto max-w-2xl">
					<h1 className="text-[15px] font-semibold text-foreground">
						Settings
					</h1>
					<p className="mt-0.5 text-[12.5px] text-muted-foreground">
						Manage workspace preferences, organization AI providers, and default
						model
					</p>
				</div>
			</div>

			<div className="mx-auto w-full max-w-2xl px-5 sm:px-6 py-8 space-y-8">
				<AccountSection />

				<OrgAiProvidersSection />

				{/* Appearance */}
				<section>
					<SectionHeader
						title="Appearance"
						description="Choose how Keystone appears on your device"
					/>
					<Card>
						<div className="px-5 py-4">
							<div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
								{THEME_OPTIONS.map(({ value, label }) => {
									const Icon = THEME_ICONS[value];
									const active = mounted && themeMode === value;
									const subtitle =
										value === 'system' && mounted
											? `Currently ${resolvedMode}`
											: null;
									return (
										<button
											key={value}
											type="button"
											onClick={() => setThemeMode(value)}
											aria-pressed={active}
											className={cn(
												'relative flex flex-col items-center gap-1.5 rounded-xl border px-4 py-4 cursor-pointer',
												'text-center transition-all duration-150',
												active
													? 'border-primary bg-primary-subtle text-primary'
													: 'border-border bg-background text-muted-foreground hover:border-primary-border hover:text-foreground',
											)}
										>
											{active && (
												<span className="absolute top-2 right-2 flex h-4 w-4 items-center justify-center rounded-full bg-primary">
													<Check className="h-2.5 w-2.5 text-primary-foreground" />
												</span>
											)}
											<Icon className="h-4 w-4" />
											<span className="text-[12px] font-medium">{label}</span>
											{subtitle && (
												<span className="text-[10.5px] opacity-75">
													{subtitle}
												</span>
											)}
										</button>
									);
								})}
							</div>
						</div>
					</Card>
				</section>

				<DefaultModelSection />

				{/* Keyboard shortcuts */}
				<section>
					<SectionHeader
						title="Keyboard shortcuts"
						description="Navigate and compose faster across threads"
					/>
					<Card>
						<div className="divide-y divide-border">
							{KEYBOARD_SHORTCUTS.map(({ keys, description }) => (
								<div
									key={description}
									className="flex items-center justify-between px-5 py-3"
								>
									<span className="text-[13px] text-muted-foreground">
										{description}
									</span>
									<div className="flex items-center gap-1">
										{keys.map((key) => (
											<kbd
												key={key}
												className={cn(
													'inline-flex h-6 min-w-[1.5rem] items-center justify-center rounded-md px-1.5',
													'border border-border bg-muted',
													'text-[11px] font-mono font-medium text-foreground shadow-xs',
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

				{/* About */}
				<section>
					<Card>
						<Row label="Platform" border>
							<span className="text-[13px] font-medium text-foreground">
								Keystone by Asynx
							</span>
						</Row>
						<Row label="Engineered by" border>
							<a
								href="https://asynx.in"
								target="_blank"
								rel="noopener noreferrer"
								className="text-[13px] text-primary hover:underline underline-offset-4"
							>
								Asynx Engineering (asynx.in)
							</a>
						</Row>
						<Row label="Version" border={false}>
							<span className="text-[13px] font-mono text-muted-foreground">
								1.0.0
							</span>
						</Row>
					</Card>
				</section>
			</div>
		</div>
	);
}
