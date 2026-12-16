'use client';

import type {
	OrgAiConfigResponse,
	OrgAiTestProviderId,
	OrgAiTestResponse,
} from '@/src/features/settings/types/orgAiConfig';
import { cn } from '@/src/lib/utils';
import {
	MaskedSecretInput,
	settingsInputClass,
	TestConnectionButton,
	TestResultFeedback,
} from './OrgAiProviderFields';
import { Card } from './SettingsPrimitives';

interface PrivateEndpointCardProps {
	config: OrgAiConfigResponse;
	privateLlmBaseUrl: string;
	privateLlmModel: string;
	privateLlmApiKey: string;
	clearedPrivateKey: boolean;
	disabled: boolean;
	testingProvider: OrgAiTestProviderId | null;
	testResult?: OrgAiTestResponse;
	onBaseUrlChange: (val: string) => void;
	onModelChange: (val: string) => void;
	onApiKeyChange: (val: string) => void;
	onToggleClearPrivateKey: () => void;
	onTest: () => void;
}

export function PrivateEndpointCard({
	config,
	privateLlmBaseUrl,
	privateLlmModel,
	privateLlmApiKey,
	clearedPrivateKey,
	disabled,
	testingProvider,
	testResult,
	onBaseUrlChange,
	onModelChange,
	onApiKeyChange,
	onToggleClearPrivateKey,
	onTest,
}: PrivateEndpointCardProps) {
	return (
		<Card>
			<div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-5 py-3.5">
				<div>
					<p className="text-[13px] font-medium text-foreground">
						Private / Self-Hosted Endpoint
					</p>
					<p className="mt-0.5 text-[11.5px] text-muted-foreground">
						Connect Ollama, vLLM, LM Studio, or an internal OpenAI-compatible
						gateway
					</p>
				</div>
				<TestConnectionButton
					testing={testingProvider === 'private'}
					disabled={
						disabled ||
						!privateLlmBaseUrl.trim() ||
						!privateLlmModel.trim() ||
						(clearedPrivateKey && !privateLlmApiKey.trim())
					}
					onClick={onTest}
				/>
			</div>

			<div className="space-y-4 px-5 py-4">
				<div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
					<div>
						<label
							htmlFor="private-llm-base-url"
							className="block text-[12px] font-medium text-foreground mb-1.5"
						>
							Base URL <span className="text-muted-foreground font-normal">(required)</span>
						</label>
						<input
							id="private-llm-base-url"
							type="url"
							value={privateLlmBaseUrl}
							onChange={(e) => onBaseUrlChange(e.target.value)}
							placeholder="https://llm.internal/v1"
							disabled={disabled}
							className={cn(settingsInputClass, 'font-mono text-[12.5px]')}
						/>
					</div>

					<div>
						<label
							htmlFor="private-llm-model"
							className="block text-[12px] font-medium text-foreground mb-1.5"
						>
							Model ID <span className="text-muted-foreground font-normal">(required)</span>
						</label>
						<input
							id="private-llm-model"
							type="text"
							value={privateLlmModel}
							onChange={(e) => onModelChange(e.target.value)}
							placeholder="llama-3.3-70b-instruct"
							disabled={disabled}
							className={cn(settingsInputClass, 'font-mono text-[12.5px]')}
						/>
					</div>
				</div>

				<p className="text-[11.5px] text-muted-foreground">
					Both Base URL and Model ID must pass Test Connection before Private Local
					LLM is enabled for your organization.
				</p>

				<MaskedSecretInput
					id="private-llm-api-key"
					label="Bearer Token / API Key"
					value={privateLlmApiKey}
					onChange={onApiKeyChange}
					maskedValue={config.private_llm_api_key_masked}
					markedForClear={clearedPrivateKey}
					onToggleClear={onToggleClearPrivateKey}
					placeholder="Optional bearer token"
					disabled={disabled}
					compact
				/>

				<TestResultFeedback result={testResult} />
			</div>
		</Card>
	);
}
