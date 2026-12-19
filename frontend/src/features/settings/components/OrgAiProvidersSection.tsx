'use client';

import { AnimatePresence, motion } from 'framer-motion';
import {
	AlertCircle,
	CheckCircle2,
	Loader2,
	Lock,
	RotateCcw,
	ShieldCheck,
} from 'lucide-react';
import { useOrgAiSettingsForm } from '@/src/features/settings/hooks/useOrgAiSettingsForm';
import {
	formatVerificationLabel,
	getCustomEndpointTestKey,
} from '@/src/features/settings/lib/orgAiFormUtils';
import type { OrgAiConfigResponse } from '@/src/features/settings/types/orgAiConfig';
import { cn } from '@/src/lib/utils';
import { CloudProvidersCard } from './CloudProvidersCard';
import { EmbeddingProviderCard } from './EmbeddingProviderCard';
import { SandboxUsageCard } from './OrgAiProviderFields';
import { PrivateEndpointCard } from './PrivateEndpointCard';
import { Card, Row, SectionHeader } from './SettingsPrimitives';

export const CUSTODY_SPECS = [
	{
		label: 'Encrypted Keys',
		hint: 'API keys are encrypted at rest and never logged.',
	},
	{
		label: 'Isolated Knowledge',
		hint: 'Documents and search indexes stay strictly within your organization.',
	},
	{
		label: 'Verified Access',
		hint: 'Every request is authenticated to your active organization.',
	},
	{
		label: 'Predictable Routing',
		hint: 'Traffic never falls back to unapproved models.',
	},
] as const;

export function CustodySpecLedgerCard() {
	return (
		<Card>
			<div className="flex items-center gap-2 border-b border-border/60 px-5 py-3.5">
				<ShieldCheck className="h-4 w-4 text-primary shrink-0" />
				<p className="text-[13px] font-medium text-foreground">
					Security &amp; Data Isolation
				</p>
			</div>
			<div className="divide-y divide-border/60">
				{CUSTODY_SPECS.map((spec) => (
					<div
						key={spec.label}
						className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 sm:gap-6 px-5 py-3"
					>
						<span className="text-[12.5px] font-medium text-foreground shrink-0">
							{spec.label}
						</span>
						<span className="text-[12px] text-muted-foreground/85 sm:text-right">
							{spec.hint}
						</span>
					</div>
				))}
			</div>
		</Card>
	);
}

export function AdminAccessCard({
	title = 'Admin Access Required',
	description = 'Only organization admins can manage BYOK keys and models.',
}: {
	title?: string;
	description?: string;
}) {
	return (
		<Card className="px-5 py-4">
			<div className="flex items-center gap-3">
				<div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-muted/50 text-muted-foreground">
					<Lock className="h-4 w-4" />
				</div>
				<div>
					<p className="text-[13px] font-semibold text-foreground">{title}</p>
					<p className="text-[12px] text-muted-foreground">{description}</p>
				</div>
			</div>
		</Card>
	);
}

export interface ExecutionTierPanelProps {
	config: OrgAiConfigResponse;
	isAdmin: boolean;
	reverting: boolean;
	confirmRevert: boolean;
	disabled: boolean;
	onRevert: () => void;
	onCancelRevert: () => void;
}

export function ExecutionTierPanel({
	config,
	isAdmin,
	reverting,
	confirmRevert,
	disabled,
	onRevert,
	onCancelRevert,
}: ExecutionTierPanelProps) {
	return (
		<section className="space-y-4">
			<SectionHeader
				title="Execution Tier"
				description="Active plan, usage limits, and security"
			/>

			<SandboxUsageCard
				isSandbox={config.is_sandbox}
				usage={config.sandbox_usage}
			/>

			<CustodySpecLedgerCard />

			{isAdmin && !config.is_sandbox && (
				<Card>
					<Row
						label="Revert to Sandbox"
						description="Remove organization keys and return to the evaluation plan."
						border={false}
					>
						<div className="flex items-center gap-2">
							{confirmRevert && !reverting && (
								<button
									type="button"
									onClick={onCancelRevert}
									className="text-[12px] text-muted-foreground hover:text-foreground cursor-pointer px-1.5"
								>
									Cancel
								</button>
							)}
							<button
								type="button"
								onClick={onRevert}
								disabled={disabled}
								className={cn(
									'inline-flex h-9 items-center gap-1.5 rounded-lg border px-3.5 text-[12.5px] font-medium cursor-pointer transition-colors',
									confirmRevert
										? 'border-destructive bg-destructive text-destructive-foreground hover:bg-destructive/90'
										: 'border-border bg-card text-muted-foreground hover:border-destructive/40 hover:text-destructive',
									'disabled:cursor-not-allowed disabled:opacity-45',
								)}
							>
								{reverting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
								<span>
									{confirmRevert ? 'Confirm Revert' : 'Revert to Sandbox'}
								</span>
							</button>
						</div>
					</Row>
				</Card>
			)}
		</section>
	);
}

export default function OrgAiProvidersSection() {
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

	const actionsDisabled = saving || reverting;

	return (
		<section id="ai-providers" className="scroll-mt-20 space-y-3.5">
			<SectionHeader
				title="AI Providers & BYOK"
				description="Organization credentials, approved models, and sandbox usage"
				rightSlot={
					isAdmin && isDirty ? (
						<span className="inline-flex items-center rounded-full border border-primary-border bg-primary-subtle px-2.5 py-0.5 text-[11px] font-medium text-primary">
							Unsaved changes
						</span>
					) : undefined
				}
			/>

			{loading && !config ? (
				<Card className="p-5" role="status" aria-live="polite">
					<div className="flex items-center gap-2.5 text-[13px] text-muted-foreground">
						<Loader2 className="h-4 w-4 animate-spin text-primary" />
						<span>Loading provider configuration…</span>
					</div>
				</Card>
			) : loadError ? (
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
			) : (
				config && (
					<>
						<ExecutionTierPanel
							config={config}
							isAdmin={isAdmin}
							reverting={reverting}
							confirmRevert={confirmRevert}
							disabled={actionsDisabled}
							onRevert={() => void handleRevertToSandbox()}
							onCancelRevert={() => setConfirmRevert(false)}
						/>

						{!isAdmin ? (
							<AdminAccessCard />
						) : (
							<form onSubmit={handleSave} className="space-y-3.5">
								<CloudProvidersCard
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
									onModelChange={(val) =>
										patchForm({ privateEmbeddingModel: val })
									}
									onTestPrivateEmbedding={() =>
										void handleTest('private_embedding')
									}
									onDiscoverModels={(force) =>
										void discoverEmbeddingModels(
											form.privateEmbeddingBaseUrl,
											force,
										)
									}
								/>

								<AnimatePresence initial={false}>
									{(incompletePrivate ||
										duplicateCustomModels.length > 0 ||
										incompleteModels.length > 0 ||
										pendingVerification.length > 0) && (
										<motion.div
											initial={{ opacity: 0, y: -4 }}
											animate={{ opacity: 1, y: 0 }}
											exit={{ opacity: 0, y: -4 }}
											role="status"
											className="flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2 text-[12px] text-amber-800 dark:text-amber-300"
										>
											<AlertCircle className="h-3.5 w-3.5 shrink-0" />
											<span>
												{incompletePrivate
													? 'Enter both Base URL and Model ID(s) for each Custom Endpoint.'
													: duplicateCustomModels.length > 0
														? `Duplicate custom model IDs across endpoints: ${duplicateCustomModels.join(', ')}.`
														: incompleteModels.length > 0
															? `Add Model ID(s) for: ${incompleteModels.join(', ')}.`
															: `Run Test before saving: ${pendingVerification
																	.map((key) =>
																		formatVerificationLabel(
																			key,
																			form.customEndpoints,
																		),
																	)
																	.join(', ')}.`}
											</span>
										</motion.div>
									)}
								</AnimatePresence>

								<div className="flex flex-wrap items-center justify-end gap-3 pt-1">
									<button
										type="submit"
										disabled={
											!isDirty ||
											actionsDisabled ||
											incompletePrivate ||
											duplicateCustomModels.length > 0 ||
											incompleteModels.length > 0 ||
											pendingVerification.length > 0
										}
										className={cn(
											'inline-flex h-9 items-center gap-2 rounded-lg px-4 cursor-pointer',
											'bg-primary text-primary-foreground text-[13px] font-medium shadow-xs',
											'hover:bg-primary/90 transition-colors duration-150',
											'disabled:cursor-not-allowed disabled:opacity-50',
										)}
									>
										{saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
										<span>{saving ? 'Saving…' : 'Save settings'}</span>
									</button>
								</div>

								<AnimatePresence>
									{saveFeedback && (
										<motion.div
											initial={{ opacity: 0, y: 4 }}
											animate={{ opacity: 1, y: 0 }}
											exit={{ opacity: 0 }}
											role="status"
											className={cn(
												'flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-[12.5px]',
												saveFeedback.type === 'success'
													? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
													: 'border-destructive/30 bg-destructive/10 text-destructive',
											)}
										>
											{saveFeedback.type === 'success' ? (
												<CheckCircle2 className="h-4 w-4 shrink-0" />
											) : (
												<AlertCircle className="h-4 w-4 shrink-0" />
											)}
											<span>{saveFeedback.message}</span>
										</motion.div>
									)}
								</AnimatePresence>
							</form>
						)}
					</>
				)
			)}
		</section>
	);
}
