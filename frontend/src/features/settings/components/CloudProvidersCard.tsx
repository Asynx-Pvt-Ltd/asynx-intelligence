'use client';

import type {
	ClearedSecrets,
	OrgAiFormState,
} from '@/src/features/settings/lib/orgAiFormUtils';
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
} from './OrgAiProviderFields';
import { Card } from './SettingsPrimitives';

interface CloudProvidersCardProps {
	config: OrgAiConfigResponse;
	form: OrgAiFormState;
	cleared: ClearedSecrets;
	disabled: boolean;
	testingProvider: OrgAiTestProviderId | null;
	testResults: Partial<Record<OrgAiTestProviderId, OrgAiTestResponse>>;
	onSecretChange: (
		field: 'openaiApiKey' | 'anthropicApiKey' | 'xaiApiKey',
		clearKey: 'openai' | 'anthropic' | 'xai',
		val: string,
	) => void;
	onAnthropicBaseUrlChange: (val: string) => void;
	onToggleClear: (key: 'openai' | 'anthropic' | 'xai') => void;
	onTest: (provider: 'openai' | 'anthropic' | 'xai') => void;
}

export function CloudProvidersCard({
	config,
	form,
	cleared,
	disabled,
	testingProvider,
	testResults,
	onSecretChange,
	onAnthropicBaseUrlChange,
	onToggleClear,
	onTest,
}: CloudProvidersCardProps) {
	return (
		<Card className="divide-y divide-border">
			<MaskedSecretInput
				id="openai-api-key"
				label="OpenAI API Key"
				description="Used for GPT-5 Mini, GPT-5.1, and OpenAI embeddings"
				value={form.openaiApiKey}
				onChange={(val) => onSecretChange('openaiApiKey', 'openai', val)}
				maskedValue={config.openai_api_key_masked}
				markedForClear={cleared.openai}
				onToggleClear={() => onToggleClear('openai')}
				placeholder="sk-proj-..."
				disabled={disabled}
				rightAction={
					<TestConnectionButton
						testing={testingProvider === 'openai'}
						disabled={
							disabled || (cleared.openai && !form.openaiApiKey.trim())
						}
						onClick={() => onTest('openai')}
					/>
				}
				testResult={testResults.openai}
			/>

			<div className="divide-y divide-border/60">
				<MaskedSecretInput
					id="anthropic-api-key"
					label="Anthropic API Key"
					description="Used for Claude Sonnet 4.5 with transparent reasoning"
					value={form.anthropicApiKey}
					onChange={(val) =>
						onSecretChange('anthropicApiKey', 'anthropic', val)
					}
					maskedValue={config.anthropic_api_key_masked}
					markedForClear={cleared.anthropic}
					onToggleClear={() => onToggleClear('anthropic')}
					placeholder="sk-ant-..."
					disabled={disabled}
					rightAction={
						<TestConnectionButton
							testing={testingProvider === 'anthropic'}
							disabled={
								disabled ||
								(cleared.anthropic && !form.anthropicApiKey.trim())
							}
							onClick={() => onTest('anthropic')}
						/>
					}
					testResult={testResults.anthropic}
				/>

				<div className="px-5 py-3.5 bg-muted/20">
					<label
						htmlFor="anthropic-base-url"
						className="block text-[12px] font-medium text-foreground mb-1.5"
					>
						Anthropic Base URL{' '}
						<span className="font-normal text-muted-foreground">
							(optional proxy / gateway)
						</span>
					</label>
					<input
						id="anthropic-base-url"
						type="url"
						value={form.anthropicBaseUrl}
						onChange={(e) => onAnthropicBaseUrlChange(e.target.value)}
						placeholder="https://api.anthropic.com"
						disabled={disabled}
						className={cn(settingsInputClass, 'font-mono text-[12.5px]')}
					/>
				</div>
			</div>

			<MaskedSecretInput
				id="xai-api-key"
				label="xAI API Key"
				description="Optional Grok provider key for organization-configured workflows"
				value={form.xaiApiKey}
				onChange={(val) => onSecretChange('xaiApiKey', 'xai', val)}
				maskedValue={config.xai_api_key_masked}
				markedForClear={cleared.xai}
				onToggleClear={() => onToggleClear('xai')}
				placeholder="xai-..."
				disabled={disabled}
				rightAction={
					<TestConnectionButton
						testing={testingProvider === 'xai'}
						disabled={disabled || (cleared.xai && !form.xaiApiKey.trim())}
						onClick={() => onTest('xai')}
					/>
				}
				testResult={testResults.xai}
			/>
		</Card>
	);
}
