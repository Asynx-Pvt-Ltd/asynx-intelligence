'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { Check, Plus, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import { parseOrgModelIds } from '@/src/constants/chat/chatModels.constants';
import type {
	ClearedSecrets,
	OrgAiFormState,
	OrgAiTestKey,
} from '@/src/features/settings/lib/orgAiFormUtils';
import type {
	OrgAiConfigResponse,
	OrgAiTestProviderId,
	OrgAiTestResponse,
} from '@/src/features/settings/types/orgAiConfig';
import { cn } from '@/src/lib/utils';
import { ModelTagInput } from './ModelTagInput';
import {
	MaskedSecretInput,
	settingsInputClass,
	TestConnectionButton,
	TestResultFeedback,
} from './OrgAiProviderFields';
import { Card } from './SettingsPrimitives';

type CloudProviderKey = 'openai' | 'anthropic' | 'xai';

interface CloudProviderMeta {
	id: CloudProviderKey;
	label: string;
	secretField: 'openaiApiKey' | 'anthropicApiKey' | 'xaiApiKey';
	modelField: 'openaiModel' | 'anthropicModel' | 'xaiModel';
	secretId: string;
	secretLabel: string;
	secretPlaceholder: string;
	modelId: string;
	modelPlaceholder: string;
}

const CLOUD_PROVIDER_CATALOG: readonly CloudProviderMeta[] = [
	{
		id: 'openai',
		label: 'OpenAI',
		secretField: 'openaiApiKey',
		modelField: 'openaiModel',
		secretId: 'openai-api-key',
		secretLabel: 'OpenAI API Key',
		secretPlaceholder: 'sk-proj-...',
		modelId: 'openai-model',
		modelPlaceholder: 'gpt-4o, gpt-5-mini',
	},
	{
		id: 'anthropic',
		label: 'Anthropic',
		secretField: 'anthropicApiKey',
		modelField: 'anthropicModel',
		secretId: 'anthropic-api-key',
		secretLabel: 'Anthropic API Key',
		secretPlaceholder: 'sk-ant-...',
		modelId: 'anthropic-model',
		modelPlaceholder: 'claude-sonnet-4-6, claude-opus-4-6',
	},
	{
		id: 'xai',
		label: 'xAI',
		secretField: 'xaiApiKey',
		modelField: 'xaiModel',
		secretId: 'xai-api-key',
		secretLabel: 'xAI API Key',
		secretPlaceholder: 'xai-...',
		modelId: 'xai-model',
		modelPlaceholder: 'grok-3',
	},
];

interface CloudProvidersCardProps {
	config: OrgAiConfigResponse;
	form: OrgAiFormState;
	cleared: ClearedSecrets;
	disabled: boolean;
	testingProvider: OrgAiTestProviderId | null;
	testResults: Partial<Record<OrgAiTestKey, OrgAiTestResponse>>;
	onSecretChange: (
		field: 'openaiApiKey' | 'anthropicApiKey' | 'xaiApiKey',
		clearKey: CloudProviderKey,
		val: string,
	) => void;
	onModelChange: (
		field: 'openaiModel' | 'anthropicModel' | 'xaiModel',
		val: string,
	) => void;
	onAnthropicBaseUrlChange: (val: string) => void;
	onToggleClear: (key: CloudProviderKey) => void;
	onTest: (provider: CloudProviderKey) => void;
}

function isProviderConfiguredInConfig(
	id: CloudProviderKey,
	config: OrgAiConfigResponse,
): boolean {
	switch (id) {
		case 'openai':
			return config.has_openai_key || Boolean(config.openai_model);
		case 'anthropic':
			return (
				config.has_anthropic_key ||
				Boolean(config.anthropic_model) ||
				Boolean(config.anthropic_base_url)
			);
		case 'xai':
			return config.has_xai_key || Boolean(config.xai_model);
	}
}

export function CloudProvidersCard({
	config,
	form,
	cleared,
	disabled,
	testingProvider,
	testResults,
	onSecretChange,
	onModelChange,
	onAnthropicBaseUrlChange,
	onToggleClear,
	onTest,
}: CloudProvidersCardProps) {
	const [expanded, setExpanded] = useState<Record<CloudProviderKey, boolean>>(() => ({
		openai: isProviderConfiguredInConfig('openai', config),
		anthropic: isProviderConfiguredInConfig('anthropic', config),
		xai: isProviderConfiguredInConfig('xai', config),
	}));

	useEffect(() => {
		setExpanded((prev) => ({
			openai: prev.openai || isProviderConfiguredInConfig('openai', config),
			anthropic:
				prev.anthropic || isProviderConfiguredInConfig('anthropic', config),
			xai: prev.xai || isProviderConfiguredInConfig('xai', config),
		}));
	}, [config]);

	const toggleProvider = (id: CloudProviderKey) => {
		setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));
	};

	return (
		<Card className="divide-y divide-border">
			<div className="px-5 py-4 space-y-3">
				<div>
					<p className="text-[13px] font-medium text-foreground">
						Model Providers
					</p>
					<p className="mt-0.5 text-[11.5px] text-muted-foreground">
						Pick a provider to add credentials and Model IDs.
					</p>
				</div>

				<div className="flex flex-wrap items-center gap-2">
					{CLOUD_PROVIDER_CATALOG.map((meta) => {
						const isActive = isProviderConfiguredInConfig(meta.id, config);
						const isOpen = expanded[meta.id];
						return (
							<motion.button
								key={meta.id}
								type="button"
								whileTap={disabled ? undefined : { scale: 0.97 }}
								disabled={disabled}
								onClick={() => toggleProvider(meta.id)}
								aria-expanded={isOpen}
								className={cn(
									'inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-[12px] font-medium cursor-pointer transition-colors',
									'disabled:cursor-not-allowed disabled:opacity-55',
									isActive
										? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
										: isOpen
											? 'border-primary bg-primary-subtle text-primary'
											: 'border-border bg-background text-foreground hover:border-primary-border',
								)}
							>
								{isActive ? (
									<Check className="h-3.5 w-3.5 shrink-0" />
								) : (
									<Plus
										className={cn(
											'h-3.5 w-3.5 shrink-0 transition-transform duration-150',
											isOpen ? 'rotate-45 opacity-90' : 'opacity-70',
										)}
									/>
								)}
								<span>{meta.label}</span>
							</motion.button>
						);
					})}

					<span
						title="Native integrations for Azure OpenAI, AWS Bedrock, and Vertex AI are coming soon. Use Custom Endpoint below today."
						className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-dashed border-border bg-muted/30 px-2.5 text-[11px] text-muted-foreground"
					>
						<Sparkles className="h-3 w-3 shrink-0 text-primary/70" />
						<span>More coming soon</span>
					</span>
				</div>
			</div>

			<AnimatePresence initial={false}>
				{CLOUD_PROVIDER_CATALOG.filter((meta) => expanded[meta.id]).map(
					(meta) => {
						const maskedValue =
							meta.id === 'openai'
								? config.openai_api_key_masked
								: meta.id === 'anthropic'
									? config.anthropic_api_key_masked
									: config.xai_api_key_masked;
						const secretValue = form[meta.secretField];
						const modelValue = form[meta.modelField];
						const isCleared = cleared[meta.id];
						const hasKeyForTest =
							!isCleared &&
							(Boolean(secretValue.trim()) || Boolean(maskedValue));

						return (
							<motion.div
								key={meta.id}
								initial={{ opacity: 0, height: 0 }}
								animate={{ opacity: 1, height: 'auto' }}
								exit={{ opacity: 0, height: 0 }}
								transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
								className="overflow-hidden divide-y divide-border/60"
							>
								<MaskedSecretInput
									id={meta.secretId}
									label={meta.secretLabel}
									value={secretValue}
									onChange={(val) =>
										onSecretChange(meta.secretField, meta.id, val)
									}
									maskedValue={maskedValue}
									markedForClear={isCleared}
									onToggleClear={() => onToggleClear(meta.id)}
									placeholder={meta.secretPlaceholder}
									disabled={disabled}
									rightAction={
										<TestConnectionButton
											testing={testingProvider === meta.id}
											disabled={disabled || !hasKeyForTest}
											onClick={() => onTest(meta.id)}
										/>
									}
								/>

								<div className="px-5 py-3.5 bg-muted/15 space-y-3">
									<div
										className={cn(
											'grid gap-3',
											meta.id === 'anthropic'
												? 'grid-cols-1 sm:grid-cols-2'
												: 'grid-cols-1',
										)}
									>
										<div>
											<label
												htmlFor={meta.modelId}
												className="block text-[12px] font-medium text-foreground mb-1"
											>
												Model ID(s)
											</label>
											<ModelTagInput
												id={meta.modelId}
												value={parseOrgModelIds(modelValue)}
												onChange={(next) =>
													onModelChange(meta.modelField, next.join(', '))
												}
												placeholder={meta.modelPlaceholder}
												disabled={disabled}
											/>
										</div>

										{meta.id === 'anthropic' && (
											<div>
												<label
													htmlFor="anthropic-base-url"
													className="block text-[12px] font-medium text-foreground mb-1"
												>
													Base URL{' '}
													<span className="font-normal text-muted-foreground">
														(optional)
													</span>
												</label>
												<input
													id="anthropic-base-url"
													type="url"
													value={form.anthropicBaseUrl}
													onChange={(e) =>
														onAnthropicBaseUrlChange(e.target.value)
													}
													placeholder="https://api.anthropic.com"
													disabled={disabled}
													className={cn(
														settingsInputClass,
														'font-mono text-[12.5px]',
													)}
												/>
											</div>
										)}
									</div>

									<TestResultFeedback result={testResults[meta.id]} />
								</div>
							</motion.div>
						);
					},
				)}
			</AnimatePresence>
		</Card>
	);
}
