'use client';

import { Check } from 'lucide-react';
import type {
	OrgAiTestProviderId,
	OrgAiTestResponse,
	OrgEmbeddingProvider,
} from '@/src/features/settings/types/orgAiConfig';
import { cn } from '@/src/lib/utils';
import {
	settingsInputClass,
	TestConnectionButton,
	TestResultFeedback,
} from './OrgAiProviderFields';
import { Card } from './SettingsPrimitives';

const EMBEDDING_OPTIONS: ReadonlyArray<{
	value: OrgEmbeddingProvider;
	label: string;
	description: string;
}> = [
	{
		value: 'openai',
		label: 'OpenAI Embeddings',
		description: 'text-embedding-3-small via organization or sandbox OpenAI key',
	},
	{
		value: 'private',
		label: 'Private Endpoint Embeddings',
		description:
			'Route document vectorization to your self-hosted OpenAI-compatible server',
	},
];

interface EmbeddingProviderCardProps {
	embeddingProvider: OrgEmbeddingProvider;
	privateEmbeddingBaseUrl: string;
	privateEmbeddingModel: string;
	disabled: boolean;
	testingProvider: OrgAiTestProviderId | null;
	testResult?: OrgAiTestResponse;
	onProviderChange: (provider: OrgEmbeddingProvider) => void;
	onBaseUrlChange: (val: string) => void;
	onModelChange: (val: string) => void;
	onTestPrivateEmbedding: () => void;
}

export function EmbeddingProviderCard({
	embeddingProvider,
	privateEmbeddingBaseUrl,
	privateEmbeddingModel,
	disabled,
	testingProvider,
	testResult,
	onProviderChange,
	onBaseUrlChange,
	onModelChange,
	onTestPrivateEmbedding,
}: EmbeddingProviderCardProps) {
	return (
		<Card>
			<div className="border-b border-border px-5 py-3.5">
				<p className="text-[13px] font-medium text-foreground">
					Embedding Provider
				</p>
				<p className="mt-0.5 text-[11.5px] text-muted-foreground">
					Select how uploaded PDF chunks are embedded into PGVector
				</p>
			</div>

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

				{embeddingProvider === 'private' && (
					<div className="rounded-xl border border-border bg-muted/20 p-4 space-y-3">
						<div className="flex flex-wrap items-center justify-between gap-2">
							<div>
								<p className="text-[12.5px] font-medium text-foreground">
									Private Embedding Server
								</p>
								<p className="text-[11px] text-muted-foreground">
									OpenAI-compatible <code className="font-mono">/embeddings</code>{' '}
									endpoint for local or VPC document indexing
								</p>
							</div>
							<TestConnectionButton
								testing={testingProvider === 'private_embedding'}
								disabled={disabled || !privateEmbeddingBaseUrl.trim()}
								onClick={onTestPrivateEmbedding}
							/>
						</div>

						<div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
							<div>
								<label
									htmlFor="private-embedding-base-url"
									className="block text-[12px] font-medium text-foreground mb-1.5"
								>
									Embedding Base URL
								</label>
								<input
									id="private-embedding-base-url"
									type="url"
									value={privateEmbeddingBaseUrl}
									onChange={(e) => onBaseUrlChange(e.target.value)}
									placeholder="http://localhost:8090/embed/v1"
									disabled={disabled}
									className={cn(settingsInputClass, 'font-mono text-[12.5px]')}
								/>
							</div>

							<div>
								<label
									htmlFor="private-embedding-model"
									className="block text-[12px] font-medium text-foreground mb-1.5"
								>
									Embedding Model ID
								</label>
								<input
									id="private-embedding-model"
									type="text"
									value={privateEmbeddingModel}
									onChange={(e) => onModelChange(e.target.value)}
									placeholder="Qwen3-Embedding-0.6B-4bit-DWQ"
									disabled={disabled}
									className={cn(settingsInputClass, 'font-mono text-[12.5px]')}
								/>
							</div>
						</div>

						<TestResultFeedback result={testResult} />
					</div>
				)}
			</div>
		</Card>
	);
}
