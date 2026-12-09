'use client';

import { cn } from '@/src/lib/utils';
import { useClerk, useOrganization, useUser } from '@clerk/nextjs';
import { Monitor, Moon, Sun, Check } from 'lucide-react';
import { CHAT_MODELS } from '@/src/constants/chat/chatModels.constants';
import { KEYBOARD_SHORTCUTS } from '@/src/constants/shortcuts.constants';
import {
	THEME_OPTIONS,
	type ThemeMode,
} from '@/src/constants/theme.constants';
import { useDefaultModelPreference } from '@/src/hooks/useDefaultModelPreference';
import { useThemePreference } from '@/src/hooks/useThemePreference';

const THEME_ICONS: Record<ThemeMode, typeof Sun> = {
	light: Sun,
	dark: Moon,
	system: Monitor,
};

function SectionHeader({
	title,
	description,
}: {
	title: string;
	description?: string;
}) {
	return (
		<div className="mb-3.5">
			<h2 className="text-[13.5px] font-semibold text-foreground">{title}</h2>
			{description && (
				<p className="mt-0.5 text-[12px] text-muted-foreground">
					{description}
				</p>
			)}
		</div>
	);
}

function Card({
	children,
	className,
}: {
	children: React.ReactNode;
	className?: string;
}) {
	return (
		<div
			className={cn(
				'rounded-2xl border border-border bg-card overflow-hidden',
				className,
			)}
		>
			{children}
		</div>
	);
}

function Row({
	label,
	description,
	children,
	border = true,
}: {
	label: string;
	description?: string;
	children?: React.ReactNode;
	border?: boolean;
}) {
	return (
		<div
			className={cn(
				'flex items-center justify-between gap-6 px-5 py-4',
				border && 'border-b border-border last:border-0',
			)}
		>
			<div className="min-w-0 flex-1">
				<p className="text-[13px] font-medium text-foreground">{label}</p>
				{description && (
					<p className="mt-0.5 text-[12px] text-muted-foreground leading-relaxed">
						{description}
					</p>
				)}
			</div>
			{children && <div className="shrink-0">{children}</div>}
		</div>
	);
}

export default function SettingsView() {
	const { user } = useUser();
	const { openUserProfile } = useClerk();
	const { organization } = useOrganization();
	const { mounted, themeMode, resolvedMode, setThemeMode } =
		useThemePreference();
	const { defaultModel, saveDefaultModel: handleModelChange } =
		useDefaultModelPreference();

	return (
		<div className="flex h-full flex-col overflow-y-auto bg-chat-screen scrollbar-thin">
			{/* Page header */}
			<div className="sticky top-0 z-10 border-b border-border bg-background/90 backdrop-blur-md px-5 sm:px-6 py-4">
				<div className="mx-auto max-w-2xl">
					<h1 className="text-[15px] font-semibold text-foreground">
						Settings
					</h1>
					<p className="mt-0.5 text-[12.5px] text-muted-foreground">
						Manage workspace preferences, default model, and organization profile
					</p>
				</div>
			</div>

			<div className="mx-auto w-full max-w-2xl px-5 sm:px-6 py-8 space-y-8">
				{/* Account */}
				<section>
					<SectionHeader
						title="Account"
						description="Your profile and organization details"
					/>
					<Card>
						<div className="flex items-center gap-4 px-5 py-4 border-b border-border">
							{user?.imageUrl ? (
								// eslint-disable-next-line @next/next/no-img-element
								<img
									src={user.imageUrl}
									alt={user.fullName ?? ''}
									className="h-10 w-10 rounded-full ring-1 ring-border"
								/>
							) : (
								<div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm font-semibold">
									{user?.firstName?.[0] ?? '?'}
								</div>
							)}
							<div className="min-w-0 flex-1">
								<p className="text-[14px] font-semibold text-foreground truncate">
									{user?.fullName ?? '—'}
								</p>
								<p className="text-[12px] text-muted-foreground truncate">
									{user?.primaryEmailAddress?.emailAddress ?? '—'}
								</p>
							</div>
							<button
								type="button"
								onClick={() => openUserProfile()}
								className={cn(
									'inline-flex items-center rounded-lg px-3 py-1.5 cursor-pointer',
									'border border-border bg-background text-[12px] font-medium text-foreground',
									'hover:border-primary-border hover:text-primary transition-colors duration-150',
								)}
							>
								Manage
							</button>
						</div>

						{organization && (
							<Row label="Organization" border={false}>
								<span className="text-[13px] font-medium text-muted-foreground">
									{organization.name}
								</span>
							</Row>
						)}
					</Card>
				</section>

				{/* Appearance */}
				<section>
					<SectionHeader
						title="Appearance"
						description="Choose how Asynx Intelligence appears on your device"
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

				{/* Default model */}
				<section>
					<SectionHeader
						title="Default model"
						description="Selected automatically when starting a new conversation"
					/>
					<Card>
						<div className="divide-y divide-border">
							{CHAT_MODELS.map((group) => (
								<div key={group.provider}>
									<div className="px-5 pt-3.5 pb-1.5">
										<span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/70">
											{group.provider}
										</span>
									</div>
									{group.options.map((option) => {
										const active = defaultModel === option.value;
										return (
											<button
												key={option.value}
												type="button"
												onClick={() => handleModelChange(option.value)}
												className={cn(
													'flex w-full items-center justify-between gap-4 px-5 py-3 cursor-pointer',
													'text-left transition-colors duration-100',
													active
														? 'bg-primary-subtle'
														: 'hover:bg-muted/40',
												)}
											>
												<div className="min-w-0">
													<p
														className={cn(
															'text-[13px] font-medium',
															active ? 'text-primary' : 'text-foreground',
														)}
													>
														{option.label}
													</p>
													<p className="mt-0.5 text-[11.5px] text-muted-foreground">
														{option.description}
													</p>
												</div>
												{active && (
													<Check className="h-4 w-4 text-primary shrink-0" />
												)}
											</button>
										);
									})}
								</div>
							))}
						</div>
					</Card>
				</section>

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
								Asynx Intelligence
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
