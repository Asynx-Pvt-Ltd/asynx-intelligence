'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, Loader2, Lock, RotateCcw } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useOrgAiSettingsForm } from '@/src/features/settings/hooks/useOrgAiSettingsForm';
import {
	formatVerificationLabel,
	getCustomEndpointTestKey,
} from '@/src/features/settings/lib/orgAiFormUtils';
import { useSlowLoadingHint } from '@/src/hooks/useSlowLoadingHint';
import { cn } from '@/src/lib/utils';
import AccountSection from './AccountSection';
import {
	AI_PROVIDER_TABS,
	ALL_TABS,
	AppearanceSection,
	isProviderSettingsTab,
	type NavTabItem,
	resolveSettingsTabFromHash,
	type SettingsTabId,
	ShortcutsSection,
	WORKSPACE_TABS,
} from './AppearanceSection';
import {
	isProviderConfiguredInConfig,
	SingleCloudProviderPanel,
} from './CloudProvidersCard';
import DefaultModelSection from './DefaultModelSection';
import { EmbeddingProviderCard } from './EmbeddingProviderCard';
import {
	AdminAccessCard,
	ExecutionTierPanel,
} from './OrgAiProvidersSection';
import { PrivateEndpointCard } from './PrivateEndpointCard';
import { Card } from './SettingsPrimitives';
import { SettingsSaveBar } from './SettingsSaveBar';

export default function SettingsView() {
	const [activeTab, setActiveTab] = useState<SettingsTabId>('account');
	const paneScrollRef = useRef<HTMLDivElement>(null);

	const {
		config,
		form,
		cleared,
		loading,
		loadError,
		saving,
		reverting,
		confirmRevert,
		setConfirmRevert,
		saveFeedback,
		testingProvider,
		testingEndpointId,
		testResults,
		isAdmin,
		isDirty,
		incompletePrivate,
		duplicateCustomModels,
		incompleteModels,
		pendingVerification,
		loadConfig,
		patchForm,
		handleSecretChange,
		toggleCleared,
		addCustomEndpoint,
		removeCustomEndpoint,
		updateCustomEndpoint,
		handleCustomEndpointSecretChange,
		toggleClearCustomEndpointKey,
		discoveryByEndpointId,
		embeddingDiscovery,
		discoverCustomEndpointModels,
		discoverEmbeddingModels,
		handleTest,
		handleSave,
		handleRevertToSandbox,
	} = useOrgAiSettingsForm();

	const isSlowProviderLoad = useSlowLoadingHint(loading && !config, 2000);

	useEffect(() => {
		const syncFromHash = () => {
			const resolved = resolveSettingsTabFromHash(window.location.hash);
			if (resolved) {
				setActiveTab(resolved);
			}
		};
		syncFromHash();
		window.addEventListener('hashchange', syncFromHash);
		return () => window.removeEventListener('hashchange', syncFromHash);
	}, []);

	const selectTab = useCallback((tab: SettingsTabId) => {
		setActiveTab(tab);
		if (typeof window !== 'undefined') {
			window.history.replaceState(null, '', `#${tab}`);
		}
		if (paneScrollRef.current) {
			paneScrollRef.current.scrollTop = 0;
		}
	}, []);

	const actionsDisabled = saving || reverting;
	const customEndpointCount = form.customEndpoints.length;

	const validationBlocker = incompletePrivate
		? 'Enter both Base URL and Model ID(s) for each Custom Endpoint.'
		: duplicateCustomModels.length > 0
			? `Duplicate custom model IDs across endpoints: ${duplicateCustomModels.join(', ')}.`
			: incompleteModels.length > 0
				? `Add Model ID(s) for: ${incompleteModels.join(', ')}.`
				: pendingVerification.length > 0
					? `Run Test before saving: ${pendingVerification
							.map((key) =>
								formatVerificationLabel(key, form.customEndpoints),
							)
							.join(', ')}.`
					: null;

	const showSaveBar =
		Boolean(isAdmin && config) &&
		(isProviderSettingsTab(activeTab) || isDirty || Boolean(saveFeedback));

	const renderNavStatus = (item: NavTabItem) => {
		if (!isAdmin && item.requiresAdmin) {
			return (
				<Lock
					aria-label="Admin access required"
					className="h-3 w-3 shrink-0 text-muted-foreground/65"
				/>
			);
		}

		if (item.id === 'execution-tier' && config) {
			return (
				<span
					aria-hidden
					className={cn(
						'h-1.5 w-1.5 shrink-0 rounded-full',
						config.is_sandbox ? 'bg-amber-500' : 'bg-emerald-500',
					)}
				/>
			);
		}

		if (
			(item.id === 'openai' ||
				item.id === 'anthropic' ||
				item.id === 'xai') &&
			config &&
			isProviderConfiguredInConfig(item.id, config)
		) {
			return (
				<span
					aria-hidden
					className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500"
				/>
			);
		}

		if (item.id === 'custom-endpoints' && customEndpointCount > 0) {
			return (
				<span className="inline-flex h-4 min-w-[1rem] items-center justify-center rounded-full border border-border/70 bg-muted/70 px-1 text-[10px] font-medium tabular-nums text-muted-foreground">
					{customEndpointCount}
				</span>
			);
		}

		return null;
	};

	const renderNavGroup = (heading: string, items: readonly NavTabItem[]) => (
		<div className="space-y-1">
			<p className="px-2.5 pb-1 text-[10.5px] font-semibold uppercase tracking-wider text-muted-foreground/70">
				{heading}
			</p>
			<div className="space-y-0.5">
				{items.map((item) => {
					const Icon = item.icon;
					const active = activeTab === item.id;
					return (
						<button
							key={item.id}
							type="button"
							onClick={() => selectTab(item.id)}
							aria-current={active ? 'page' : undefined}
							className={cn(
								'relative flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-[12.5px] cursor-pointer transition-colors duration-150',
								active
									? 'font-medium text-foreground'
									: 'text-sidebar-foreground hover:text-foreground',
							)}
						>
							{active && (
								<motion.span
									layoutId="settingsRailPill"
									transition={{ type: 'spring', stiffness: 420, damping: 34 }}
									className="absolute inset-0 rounded-lg border border-border/60 bg-sidebar-accent shadow-xs"
								/>
							)}
							<span className="relative z-10 flex min-w-0 items-center gap-2.5">
								<Icon
									className={cn(
										'h-3.5 w-3.5 shrink-0',
										active ? 'text-primary' : 'text-muted-foreground/80',
									)}
								/>
								<span className="truncate">{item.label}</span>
							</span>
							<span className="relative z-10 flex items-center">
								{renderNavStatus(item)}
							</span>
						</button>
					);
				})}
			</div>
		</div>
	);

	const renderProviderTabBody = () => {
		if (loading && !config) {
			return (
				<Card className="p-5 space-y-3" role="status" aria-live="polite">
					<div className="flex items-center gap-2.5 text-[13px] text-muted-foreground">
						<Loader2 className="h-4 w-4 animate-spin text-primary shrink-0" />
						<span>
							{isSlowProviderLoad
								? 'Waking AI workspace…'
								: 'Loading provider configuration…'}
						</span>
					</div>
					<div className="space-y-2 pt-1">
						<div className="h-9 w-full rounded-lg shimmer" />
						<div className="h-9 w-2/3 rounded-lg shimmer" />
					</div>
				</Card>
			);
		}

		if (loadError) {
			return (
				<Card className="p-5" role="alert">
					<div className="flex flex-wrap items-center justify-between gap-3">
						<div className="flex items-center gap-2 text-[13px] text-destructive">
							<AlertCircle className="h-4 w-4 shrink-0" />
							<span>{loadError}</span>
						</div>
						<button
							type="button"
							onClick={() => void loadConfig()}
							className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-[12px] font-medium text-foreground hover:bg-muted cursor-pointer"
						>
							<RotateCcw className="h-3.5 w-3.5" />
							<span>Retry</span>
						</button>
					</div>
				</Card>
			);
		}

		if (!config) return null;

		if (activeTab === 'execution-tier') {
			return (
				<ExecutionTierPanel
					config={config}
					isAdmin={isAdmin}
					reverting={reverting}
					confirmRevert={confirmRevert}
					disabled={actionsDisabled}
					onRevert={() => void handleRevertToSandbox()}
					onCancelRevert={() => setConfirmRevert(false)}
				/>
			);
		}

		if (!isAdmin) {
			return <AdminAccessCard />;
		}

		if (
			activeTab === 'openai' ||
			activeTab === 'anthropic' ||
			activeTab === 'xai'
		) {
			return (
				<SingleCloudProviderPanel
					provider={activeTab}
					config={config}
					form={form}
					cleared={cleared}
					disabled={actionsDisabled}
					testingProvider={testingProvider}
					testResults={testResults}
					onSecretChange={handleSecretChange}
					onModelChange={(field, val) => patchForm({ [field]: val })}
					onAnthropicBaseUrlChange={(val) =>
						patchForm({ anthropicBaseUrl: val })
					}
					onToggleClear={toggleCleared}
					onTest={(provider) => void handleTest(provider)}
				/>
			);
		}

		if (activeTab === 'custom-endpoints') {
			return (
				<PrivateEndpointCard
					endpoints={form.customEndpoints}
					disabled={actionsDisabled}
					testingEndpointId={testingEndpointId}
					testResults={testResults}
					discoveryByEndpointId={discoveryByEndpointId}
					onAddEndpoint={addCustomEndpoint}
					onRemoveEndpoint={removeCustomEndpoint}
					onUpdateEndpoint={updateCustomEndpoint}
					onEndpointSecretChange={handleCustomEndpointSecretChange}
					onToggleClearEndpointKey={toggleClearCustomEndpointKey}
					onTestEndpoint={(endpointId) =>
						void handleTest(getCustomEndpointTestKey(endpointId))
					}
					onDiscoverEndpointModels={(endpointId, force) =>
						void discoverCustomEndpointModels(endpointId, force)
					}
				/>
			);
		}

		if (activeTab === 'embeddings') {
			return (
				<EmbeddingProviderCard
					embeddingProvider={form.embeddingProvider}
					privateEmbeddingBaseUrl={form.privateEmbeddingBaseUrl}
					privateEmbeddingModel={form.privateEmbeddingModel}
					disabled={actionsDisabled}
					testingProvider={testingProvider}
					testResult={testResults.private_embedding}
					discovery={embeddingDiscovery}
					onProviderChange={(provider) =>
						patchForm({ embeddingProvider: provider })
					}
					onBaseUrlChange={(val) =>
						patchForm({ privateEmbeddingBaseUrl: val })
					}
					onModelChange={(val) => patchForm({ privateEmbeddingModel: val })}
					onTestPrivateEmbedding={() => void handleTest('private_embedding')}
					onDiscoverModels={(force) =>
						void discoverEmbeddingModels(form.privateEmbeddingBaseUrl, force)
					}
				/>
			);
		}

		return null;
	};

	const renderActiveTabContent = () => {
		switch (activeTab) {
			case 'account':
				return <AccountSection />;

			case 'appearance':
				return <AppearanceSection />;

			case 'default-model':
				return <DefaultModelSection onNavigateTab={(tab) => selectTab(tab)} />;

			case 'shortcuts':
				return <ShortcutsSection />;

			default:
				return renderProviderTabBody();
		}
	};

	return (
		<div className="flex h-full flex-col md:flex-row overflow-hidden bg-chat-screen">
			{/* Desktop Left Nav Rail */}
			<aside
				aria-label="Settings sections"
				className="hidden md:flex w-[228px] shrink-0 flex-col justify-between border-r border-border/60 bg-sidebar/50 px-3 py-5 overflow-y-auto scrollbar-thin"
			>
				<div className="space-y-6">
					<div className="px-2.5">
						<h1 className="text-[15px] font-semibold tracking-tight text-foreground">
							Settings
						</h1>
						<p className="mt-0.5 text-[11.5px] text-muted-foreground/75">
							Workspace &amp; AI
						</p>
					</div>

					<nav className="space-y-5">
						{renderNavGroup('Workspace', WORKSPACE_TABS)}
						{renderNavGroup('AI PROVIDERS', AI_PROVIDER_TABS)}
					</nav>
				</div>

				<footer className="mt-6 flex items-center justify-between border-t border-border/50 px-2.5 pt-4 text-[11.5px] text-muted-foreground/70">
					<span>Keystone</span>
					<a
						href="https://asynx.in"
						target="_blank"
						rel="noopener noreferrer"
						className="hover:text-foreground transition-colors"
					>
						Asynx
					</a>
				</footer>
			</aside>

			{/* Mobile Top Pill Nav */}
			<nav
				aria-label="Settings sections"
				className="flex md:hidden items-center gap-1.5 overflow-x-auto border-b border-border/60 bg-sidebar/50 px-4 py-2.5 shrink-0 scrollbar-none"
			>
				{ALL_TABS.map((item) => {
					const active = activeTab === item.id;
					return (
						<button
							key={item.id}
							type="button"
							onClick={() => selectTab(item.id)}
							aria-current={active ? 'page' : undefined}
							className={cn(
								'inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12px] font-medium cursor-pointer transition-colors',
								active
									? 'border-primary-border bg-primary-subtle text-primary'
									: 'border-border/60 bg-background/70 text-muted-foreground hover:text-foreground',
							)}
						>
							<span>{item.label}</span>
							{renderNavStatus(item)}
						</button>
					);
				})}
			</nav>

			{/* Right Single-Focus Pane */}
			<div className="flex-1 flex flex-col min-w-0 overflow-hidden">
				<div
					ref={paneScrollRef}
					className="flex-1 overflow-y-auto px-6 sm:px-10 py-8 scrollbar-thin"
				>
					<div className="mx-auto w-full max-w-[620px]">
						<AnimatePresence mode="wait" initial={false}>
							<motion.div
								key={activeTab}
								initial={{ opacity: 0, y: 6 }}
								animate={{ opacity: 1, y: 0 }}
								exit={{ opacity: 0, y: -4 }}
								transition={{ duration: 0.15 }}
							>
								{renderActiveTabContent()}
							</motion.div>
						</AnimatePresence>
					</div>
				</div>

				<SettingsSaveBar
					show={showSaveBar}
					isDirty={isDirty}
					saving={saving}
					actionsDisabled={actionsDisabled}
					validationBlocker={validationBlocker}
					saveFeedback={saveFeedback}
					onSave={handleSave}
				/>
			</div>
		</div>
	);
}
