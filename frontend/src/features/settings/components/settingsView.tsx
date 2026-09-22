'use client';

import { cn } from '@/src/lib/utils';
import { useOrganization, useUser } from '@clerk/nextjs';
import { useTheme } from 'next-themes';
import { useEffect, useState } from 'react';
import { Monitor, Moon, Sun, Check } from 'lucide-react';
import { CHAT_MODELS, DEFAULT_CHAT_MODEL, type ChatModelId } from '@/src/constants/chat/chatModels.constants';

const KEYBOARD_SHORTCUTS = [
	{ keys: ['Enter'], description: 'Send message' },
	{ keys: ['Shift', 'Enter'], description: 'New line in message' },
	{ keys: ['⌘', '/'], description: 'Open keyboard shortcuts' },
	{ keys: ['Esc'], description: 'Close panel / cancel edit' },
];

const THEME_OPTIONS = [
	{ value: 'light', label: 'Light', icon: Sun },
	{ value: 'dark', label: 'Dark', icon: Moon },
	{ value: 'system', label: 'System', icon: Monitor },
] as const;

function SectionHeader({ title, description }: { title: string; description?: string }) {
	return (
		<div className="mb-4">
			<h2 className="text-[13px] font-semibold text-foreground">{title}</h2>
			{description && (
				<p className="mt-0.5 text-[12px] text-muted-foreground">{description}</p>
			)}
		</div>
	);
}

function Card({ children, className }: { children: React.ReactNode; className?: string }) {
	return (
		<div className={cn('rounded-xl border border-border bg-card overflow-hidden', className)}>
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
	const { organization } = useOrganization();
	const { theme, setTheme } = useTheme();
	const [mounted, setMounted] = useState(false);
	const [defaultModel, setDefaultModel] = useState<ChatModelId>(DEFAULT_CHAT_MODEL);

	useEffect(() => {
		setMounted(true);
		const saved = localStorage.getItem('aria-default-model') as ChatModelId | null;
		if (saved) setDefaultModel(saved);
	}, []);

	const handleModelChange = (model: ChatModelId) => {
		setDefaultModel(model);
		localStorage.setItem('aria-default-model', model);
	};

	return (
		<div className="flex h-full flex-col overflow-y-auto bg-chat-screen">
			{/* Page header */}
			<div className="sticky top-0 z-10 border-b border-border bg-background px-6 py-4">
				<div className="mx-auto max-w-2xl">
					<h1 className="text-[15px] font-semibold text-foreground">Settings</h1>
					<p className="mt-0.5 text-[12px] text-muted-foreground">
						Manage your account, appearance, and preferences
					</p>
				</div>
			</div>

			<div className="mx-auto w-full max-w-2xl px-6 py-8 space-y-8">
				{/* ── Account ─────────────────────────────────────────── */}
				<section>
					<SectionHeader
						title="Account"
						description="Your profile and organization details"
					/>
					<Card>
						{/* Avatar + name */}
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
							<a
								href="/user-profile"
								className={cn(
									'inline-flex items-center rounded-md px-3 py-1.5',
									'border border-border bg-background text-[12px] font-medium text-foreground',
									'hover:border-primary/40 hover:text-primary transition-colors duration-150',
								)}
							>
								Manage
							</a>
						</div>

						{organization && (
							<Row label="Organization" border={false}>
								<span className="text-[13px] text-muted-foreground">
									{organization.name}
								</span>
							</Row>
						)}
					</Card>
				</section>

				{/* ── Appearance ──────────────────────────────────────── */}
				<section>
					<SectionHeader
						title="Appearance"
						description="Choose how Aria looks on your device"
					/>
					<Card>
						<div className="px-5 py-4">
							<div className="grid grid-cols-3 gap-2">
								{THEME_OPTIONS.map(({ value, label, icon: Icon }) => {
									const active = mounted ? theme === value : value === 'light';
									return (
										<button
											key={value}
											type="button"
											onClick={() => setTheme(value)}
											className={cn(
												'relative flex flex-col items-center gap-2.5 rounded-lg border px-4 py-4',
												'text-center transition-all duration-150',
												active
													? 'border-primary bg-primary-subtle text-primary'
													: 'border-border bg-background text-muted-foreground hover:border-primary/30 hover:text-foreground',
											)}
										>
											{active && (
												<span className="absolute top-2 right-2 flex h-4 w-4 items-center justify-center rounded-full bg-primary">
													<Check className="h-2.5 w-2.5 text-primary-foreground" />
												</span>
											)}
											<Icon className="h-5 w-5" />
											<span className="text-[12px] font-medium">{label}</span>
										</button>
									);
								})}
							</div>
						</div>
					</Card>
				</section>

				{/* ── Default model ────────────────────────────────────── */}
				<section>
					<SectionHeader
						title="Default model"
						description="The model used when you start a new conversation"
					/>
					<Card>
						<div className="divide-y divide-border">
							{CHAT_MODELS.map((group) => (
								<div key={group.provider}>
									<div className="px-5 pt-3 pb-1">
										<span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/50">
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
													'flex w-full items-center justify-between px-5 py-3',
													'text-left transition-colors duration-100',
													active
														? 'bg-primary-subtle'
														: 'hover:bg-muted/40',
												)}
											>
												<span
													className={cn(
														'text-[13px] font-medium',
														active ? 'text-primary' : 'text-foreground',
													)}
												>
													{option.label}
												</span>
												{active && (
													<Check className="h-3.5 w-3.5 text-primary" />
												)}
											</button>
										);
									})}
								</div>
							))}
						</div>
					</Card>
				</section>

				{/* ── Keyboard shortcuts ───────────────────────────────── */}
				<section>
					<SectionHeader
						title="Keyboard shortcuts"
						description="Speed up your workflow with these shortcuts"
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
													'inline-flex h-6 min-w-[1.5rem] items-center justify-center rounded px-1.5',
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

				{/* ── About ────────────────────────────────────────────── */}
				<section>
					<Card>
						<Row label="Product" border>
							<span className="text-[13px] text-muted-foreground">Aria by Asynx Intelligence</span>
						</Row>
						<Row label="Version" border={false}>
							<span className="text-[13px] font-mono text-muted-foreground">1.0.0</span>
						</Row>
					</Card>
				</section>
			</div>
		</div>
	);
}
