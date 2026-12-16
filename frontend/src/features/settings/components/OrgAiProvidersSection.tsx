'use client';

import {
	AlertCircle,
	CheckCircle2,
	Loader2,
	Lock,
	RotateCcw,
} from 'lucide-react';
import { useOrgAiSettingsForm } from '@/src/features/settings/hooks/useOrgAiSettingsForm';
import { cn } from '@/src/lib/utils';
import { CloudProvidersCard } from './CloudProvidersCard';
import { EmbeddingProviderCard } from './EmbeddingProviderCard';
import { SandboxUsageCard } from './OrgAiProviderFields';
import { PrivateEndpointCard } from './PrivateEndpointCard';
import { Card, SectionHeader } from './SettingsPrimitives';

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
		testResults,
		isAdmin,
		isDirty,
		incompletePrivate,
		pendingVerification,
		loadConfig,
		patchForm,
		handleSecretChange,
		toggleCleared,
		handleTest,
		handleSave,
		handleRevertToSandbox,
	} = useOrgAiSettingsForm();

	const actionsDisabled = saving || reverting;

	return (
		<section id="ai-providers" className="scroll-mt-20 space-y-4">
			<SectionHeader
				title="AI Providers & BYOK"
				description="Configure organization-scoped API keys, private endpoints, and sandbox quota limits"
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
						<span>Loading organization AI configuration…</span>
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
						<SandboxUsageCard
							isSandbox={config.is_sandbox}
							usage={config.sandbox_usage}
						/>

						{!isAdmin ? (
							<Card className="px-5 py-5">
								<div className="flex items-start gap-3">
									<div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-muted/50 text-muted-foreground">
										<Lock className="h-4 w-4" />
									</div>
									<div className="space-y-1">
										<p className="text-[13px] font-semibold text-foreground">
											Administrator Access Required
										</p>
										<p className="text-[12.5px] leading-relaxed text-muted-foreground">
											Only organization administrators can configure BYOK API keys,
											self-hosted LLM endpoints, or revert to the evaluation sandbox.
										</p>
									</div>
								</div>
							</Card>
						) : (
							<form onSubmit={handleSave} className="space-y-4">
								<CloudProvidersCard
									config={config}
									form={form}
									cleared={cleared}
									disabled={actionsDisabled}
									testingProvider={testingProvider}
									testResults={testResults}
									onSecretChange={handleSecretChange}
									onAnthropicBaseUrlChange={(val) =>
										patchForm({ anthropicBaseUrl: val })
									}
									onToggleClear={toggleCleared}
									onTest={(provider) => void handleTest(provider)}
								/>

								<PrivateEndpointCard
									config={config}
									privateLlmBaseUrl={form.privateLlmBaseUrl}
									privateLlmModel={form.privateLlmModel}
									privateLlmApiKey={form.privateLlmApiKey}
									clearedPrivateKey={cleared.privateKey}
									disabled={actionsDisabled}
									testingProvider={testingProvider}
									testResult={testResults.private}
									onBaseUrlChange={(val) => patchForm({ privateLlmBaseUrl: val })}
									onModelChange={(val) => patchForm({ privateLlmModel: val })}
									onApiKeyChange={(val) =>
										handleSecretChange('privateLlmApiKey', 'privateKey', val)
									}
									onToggleClearPrivateKey={() => toggleCleared('privateKey')}
									onTest={() => void handleTest('private')}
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

								{(incompletePrivate || pendingVerification.length > 0) && (
									<div
										role="status"
										className="flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-[12px] text-amber-800 dark:text-amber-300"
									>
										<AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
										<span>
											{incompletePrivate
												? 'Enter both Base URL and Model ID for the Private / Self-Hosted endpoint.'
												: `Run Test Connection for modified providers before saving: ${pendingVerification.join(', ')}.`}
										</span>
									</div>
								)}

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
													? 'Confirm Revert to Sandbox'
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
										<span>
											{saving ? 'Verifying & Saving…' : 'Save provider settings'}
										</span>
									</button>
								</div>

								{saveFeedback && (
									<div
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
									</div>
								)}
							</form>
						)}
					</>
				)
			)}
		</section>
	);
}
