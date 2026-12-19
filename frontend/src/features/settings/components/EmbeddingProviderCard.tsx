'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { Check } from 'lucide-react';
import { useEffect } from 'react';
import {
	type EndpointModelDiscoveryState,
	isDiscoverableEndpointUrl,
} from '@/src/features/settings/hooks/useOrgAiSettingsForm';
import type {
	OrgAiTestProviderId,
	OrgAiTestResponse,
	OrgEmbeddingProvider,
} from '@/src/features/settings/types/orgAiConfig';
import { cn } from '@/src/lib/utils';
import {
	COMMON_EMBEDDING_MODEL_SUGGESTIONS,
	EndpointModelPicker,
} from './EndpointModelPicker';
import {
	settingsInputClass,
	TestConnectionButton,
	TestResultFeedback,
} from './OrgAiProviderFields';
import { Card, SectionHeader } from './SettingsPrimitives';

const EMBEDDING_OPTIONS: ReadonlyArray<{
	value: OrgEmbeddingProvider;
	label: string;
	description: string;
}> = [
	{
		value: 'openai',
		label: 'OpenAI',
		description: 'Standard indexing via your OpenAI key',
	},
	{
		value: 'private',
		label: 'Private Server',
		description: 'Self-hosted document indexing',
	},
];

interface EmbeddingProviderCardProps {
	embeddingProvider: OrgEmbeddingProvider;
	privateEmbeddingBaseUrl: string;
	privateEmbeddingModel: string;
	disabled: boolean;
	testingProvider: OrgAiTestProviderId | null;
	testResult?: OrgAiTestResponse;
	discovery?: EndpointModelDiscoveryState;
	onProviderChange: (provider: OrgEmbeddingProvider) => void;
	onBaseUrlChange: (val: string) => void;
	onModelChange: (val: string) => void;
	onTestPrivateEmbedding: () => void;
	onDiscoverModels: (force?: boolean) => void;
}

export function EmbeddingProviderCard({
	embeddingProvider,
	privateEmbeddingBaseUrl,
	privateEmbeddingModel,
	disabled,
	testingProvider,
	testResult,
	discovery,
	onProviderChange,
	onBaseUrlChange,
	onModelChange,
	onTestPrivateEmbedding,
	onDiscoverModels,
}: EmbeddingProviderCardProps) {
	useEffect(() => {
		if (
			embeddingProvider !== 'private' ||
			!isDiscoverableEndpointUrl(privateEmbeddingBaseUrl)
		) {
			return;
		}
		const timer = setTimeout(() => {
			onDiscoverModels();
		}, 550);
		return () => clearTimeout(timer);
	}, [embeddingProvider, privateEmbeddingBaseUrl, onDiscoverModels]);

	const selectedModels = privateEmbeddingModel.trim()
		? [privateEmbeddingModel.trim()]
		: [];

	return (
		<section>
			<SectionHeader
				title="Embeddings"
				description="Document search indexing"
			/>
			<Card>
				<div className="p-5 space-y-4">
					<div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
						{EMBEDDING_OPTIONS.map((option) => {
							const active = embeddingProvider === option.value;
							return (
								<button
									key={option.value}
									type="button"
									disabled={disabled}
									onClick={() => onProviderChange(option.value)}
									aria-pressed={active}
									className={cn(
										'relative flex flex-col items-start gap-1 rounded-xl border px-4 py-3.5 text-left cursor-pointer transition-all duration-150',
										'disabled:cursor-not-allowed disabled:opacity-55',
										active
											? 'border-primary bg-primary-subtle'
											: 'border-border bg-background hover:border-primary-border',
									)}
								>
									{active && (
										<span className="absolute top-2.5 right-2.5 flex h-4 w-4 items-center justify-center rounded-full bg-primary">
											<Check className="h-2.5 w-2.5 text-primary-foreground" />
										</span>
									)}
									<span
										className={cn(
											'text-[12.5px] font-semibold',
											active ? 'text-primary' : 'text-foreground',
										)}
									>
										{option.label}
									</span>
									<span className="text-[11.5px] leading-snug text-muted-foreground pr-5">
										{option.description}
									</span>
								</button>
							);
						})}
					</div>

					<AnimatePresence initial={false}>
						{embeddingProvider === 'private' && (
							<motion.div
								initial={{ opacity: 0, height: 0 }}
								animate={{ opacity: 1, height: 'auto' }}
								exit={{ opacity: 0, height: 0 }}
								transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
								className="overflow-hidden"
							>
								<div className="rounded-xl border border-border bg-muted/20 p-4 space-y-3.5">
									<div className="flex flex-wrap items-center justify-between gap-2">
										<div>
											<p className="text-[12.5px] font-medium text-foreground">
												Private Indexing Server
											</p>
											<p className="text-[11px] text-muted-foreground">
												Self-hosted endpoint
											</p>
										</div>
										<TestConnectionButton
											testing={testingProvider === 'private_embedding'}
											disabled={disabled || !privateEmbeddingBaseUrl.trim()}
											onClick={onTestPrivateEmbedding}
										/>
									</div>

									<div>
										<label
											htmlFor="private-embedding-base-url"
											className="block text-[12px] font-medium text-foreground mb-1"
										>
											Base URL
										</label>
										<input
											id="private-embedding-base-url"
											type="url"
											value={privateEmbeddingBaseUrl}
											onChange={(e) => onBaseUrlChange(e.target.value)}
											onBlur={() => {
												if (isDiscoverableEndpointUrl(privateEmbeddingBaseUrl)) {
													onDiscoverModels();
												}
											}}
											placeholder="https://embed.internal/v1"
											disabled={disabled}
											className={cn(
												settingsInputClass,
												'font-mono text-[12.5px]',
											)}
										/>
									</div>

									<EndpointModelPicker
										inputId="private-embedding"
										baseUrl={privateEmbeddingBaseUrl}
										selectedModels={selectedModels}
										selectionMode="single"
										label="Model"
										suggestions={COMMON_EMBEDDING_MODEL_SUGGESTIONS}
										manualPlaceholder="Search or enter model name (e.g. nomic-embed-text)"
										discovery={discovery}
										disabled={disabled}
										onChangeModels={(models) => onModelChange(models[0] ?? '')}
										onRefreshModels={() => onDiscoverModels(true)}
									/>

									<TestResultFeedback result={testResult} />
								</div>
							</motion.div>
						)}
					</AnimatePresence>
				</div>
			</Card>
		</section>
	);
}
