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
import { cn } from '@/src/lib/utils';
import { CloudProvidersCard } from './CloudProvidersCard';
import { EmbeddingProviderCard } from './EmbeddingProviderCard';
import { SandboxUsageCard } from './OrgAiProviderFields';
import { PrivateEndpointCard } from './PrivateEndpointCard';
import { Card, SectionHeader } from './SettingsPrimitives';

const CUSTODY_PILLS = [
	{
		label: 'Fernet Encrypted',
		hint: 'Encrypted at rest; decrypted only in-memory per request.',
	},
	{
		label: 'Org PGVector',
		hint: 'Vectors partitioned strictly under org_{org_id}_ collections.',
	},
	{
		label: 'Signed BFF',
		hint: 'Tenant org claims verified via X-Internal-API-Key.',
	},
	{
		label: 'No Silent Fallback',
		hint: 'Unverified providers remain locked and never reroute silently.',
	},
] as const;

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
						<div className="flex flex-wrap items-center gap-1.5">
							{CUSTODY_PILLS.map((pill) => (
								<span
									key={pill.label}
									title={pill.hint}
									className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-1 text-[11px] font-medium text-muted-foreground"
								>
									<ShieldCheck className="h-3 w-3 text-primary shrink-0" />
									<span>{pill.label}</span>
								</span>
							))}
						</div>

						<SandboxUsageCard
							isSandbox={config.is_sandbox}
							usage={config.sandbox_usage}
						/>

						{!isAdmin ? (
							<Card className="px-5 py-4">
								<div className="flex items-center gap-3">
									<div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-muted/50 text-muted-foreground">
										<Lock className="h-4 w-4" />
									</div>
									<div>
										<p className="text-[13px] font-semibold text-foreground">
											Admin Access Required
										</p>
										<p className="text-[12px] text-muted-foreground">
											Only organization admins can manage BYOK keys and models.
										</p>
									</div>
								</div>
							</Card>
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
									onAddEndpoint={addCustomEndpoint}
									onRemoveEndpoint={removeCustomEndpoint}
									onUpdateEndpoint={updateCustomEndpoint}
									onEndpointSecretChange={handleCustomEndpointSecretChange}
									onToggleClearEndpointKey={toggleClearCustomEndpointKey}
									onTestEndpoint={(endpointId) =>
										void handleTest(getCustomEndpointTestKey(endpointId))
									}
								/>

								<EmbeddingProviderCard
									embeddingProvider={form.embeddingProvider}
									privateEmbeddingBaseUrl={form.privateEmbeddingBaseUrl}
									privateEmbeddingModel={form.privateEmbeddingModel}
									disabled={actionsDisabled}
									testingProvider={testingProvider}
									testResult={testResults.private_embedding}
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

								<div className="flex flex-wrap items-center justify-between gap-3 pt-1">
									<div className="flex items-center gap-2">
										<button
											type="button"
											onClick={() => void handleRevertToSandbox()}
											disabled={actionsDisabled || config.is_sandbox}
											className={cn(
												'inline-flex h-9 items-center gap-1.5 rounded-lg border px-3.5 text-[12.5px] font-medium cursor-pointer transition-colors',
												confirmRevert
													? 'border-destructive bg-destructive text-destructive-foreground hover:bg-destructive/90'
													: 'border-border bg-card text-muted-foreground hover:border-destructive/40 hover:text-destructive',
												'disabled:cursor-not-allowed disabled:opacity-45',
											)}
										>
											{reverting && (
												<Loader2 className="h-3.5 w-3.5 animate-spin" />
											)}
											<span>
												{confirmRevert
													? 'Confirm Revert'
													: 'Revert to Sandbox'}
											</span>
										</button>

										{confirmRevert && !reverting && (
											<button
												type="button"
												onClick={() => setConfirmRevert(false)}
												className="text-[12px] text-muted-foreground hover:text-foreground cursor-pointer px-1.5"
											>
												Cancel
											</button>
										)}
									</div>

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
