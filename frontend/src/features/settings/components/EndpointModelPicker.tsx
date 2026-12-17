'use client';

import {
	Check,
	Loader2,
	Plus,
	RefreshCw,
	Search,
	X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
	type EndpointModelDiscoveryState,
	isDiscoverableEndpointUrl,
} from '@/src/features/settings/hooks/useOrgAiSettingsForm';
import type { CustomEndpointFormItem } from '@/src/features/settings/lib/orgAiFormUtils';
import { useSlowLoadingHint } from '@/src/hooks/useSlowLoadingHint';
import { cn } from '@/src/lib/utils';
import { ModelTagInput } from './ModelTagInput';
import { settingsInputClass } from './OrgAiProviderFields';

const COMMON_PRIVATE_MODEL_SUGGESTIONS: readonly string[] = [
	'mlx-community/Qwen2.5-7B-Instruct-4bit',
	'mlx-community/Qwen3-30B-A3B-Instruct-2507-4bit',
	'mlx-community/gemma-3-12b-it-4bit',
	'llama-3.3-70b-instruct',
	'qwen2.5:14b',
	'deepseek-r1:14b',
	'mistral-large-latest',
];

interface EndpointModelPickerProps {
	endpoint: CustomEndpointFormItem;
	discovery?: EndpointModelDiscoveryState;
	disabled: boolean;
	onChangeModels: (next: string[]) => void;
	onRefreshModels: () => void;
}

export function EndpointModelPicker({
	endpoint,
	discovery,
	disabled,
	onChangeModels,
	onRefreshModels,
}: EndpointModelPickerProps) {
	const [searchQuery, setSearchQuery] = useState('');
	const [showManualOverride, setShowManualOverride] = useState(false);

	const canQuery = isDiscoverableEndpointUrl(endpoint.baseUrl);
	const isDiscovering = Boolean(discovery?.loading);
	const isSlowQuery = useSlowLoadingHint(isDiscovering, 2000);
	const hasDiscoveredList = Boolean(
		discovery?.ok && discovery.models.length > 0,
	);
	const autoListFailed = discovery?.ok === false && !isDiscovering;

	const selectableModels = useMemo(() => {
		if (!hasDiscoveredList || !discovery) return [];
		const seen = new Set<string>(discovery.models);
		const extraSaved = endpoint.models.filter((m) => !seen.has(m));
		return [...discovery.models, ...extraSaved];
	}, [hasDiscoveredList, discovery, endpoint.models]);

	const filteredDiscovered = useMemo(() => {
		const q = searchQuery.trim().toLowerCase();
		if (!q) return selectableModels;
		return selectableModels.filter((id) => id.toLowerCase().includes(q));
	}, [selectableModels, searchQuery]);

	const manualSuggestions = useMemo(() => {
		const selectedSet = new Set(endpoint.models);
		const q = searchQuery.trim().toLowerCase();
		return COMMON_PRIVATE_MODEL_SUGGESTIONS.filter(
			(id) => !selectedSet.has(id) && (!q || id.toLowerCase().includes(q)),
		);
	}, [endpoint.models, searchQuery]);

	const toggleModel = (modelId: string) => {
		if (disabled) return;
		if (endpoint.models.includes(modelId)) {
			onChangeModels(endpoint.models.filter((m) => m !== modelId));
		} else {
			onChangeModels([...endpoint.models, modelId]);
		}
	};

	const addManualModel = (modelId: string) => {
		const cleaned = modelId.trim();
		if (disabled || !cleaned || endpoint.models.includes(cleaned)) return;
		onChangeModels([...endpoint.models, cleaned]);
		setSearchQuery('');
	};

	return (
		<div className="space-y-2.5">
			<div className="flex flex-wrap items-center justify-between gap-2">
				<div className="flex items-center gap-2">
					<label
						htmlFor={`custom-endpoint-model-search-${endpoint.id}`}
						className="text-[12px] font-medium text-foreground"
					>
						Models
					</label>
					{endpoint.models.length > 0 && (
						<span className="rounded-full bg-primary-subtle px-2 py-0.5 text-[10.5px] font-medium text-primary tabular-nums">
							{endpoint.models.length} selected
						</span>
					)}
				</div>

				{canQuery && (
					<button
						type="button"
						onClick={onRefreshModels}
						disabled={disabled || isDiscovering}
						className={cn(
							'inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium cursor-pointer',
							'text-muted-foreground hover:bg-muted/70 hover:text-foreground transition-colors',
							'disabled:cursor-not-allowed disabled:opacity-50',
						)}
					>
						<RefreshCw
							className={cn('h-3 w-3', isDiscovering && 'animate-spin')}
						/>
						<span>{isDiscovering ? 'Querying…' : 'Query models'}</span>
					</button>
				)}
			</div>

			{/* Loading state on first query */}
			{isDiscovering && !hasDiscoveredList && (
				<div
					role="status"
					className="rounded-xl border border-border/70 bg-muted/20 px-3.5 py-3 space-y-2"
				>
					<div className="flex items-center gap-2 text-[12px] text-muted-foreground">
						<Loader2 className="h-3.5 w-3.5 animate-spin text-primary shrink-0" />
						<span>
							{isSlowQuery
								? 'Waking endpoint and listing available models…'
								: 'Querying endpoint for available models…'}
						</span>
					</div>
					<div className="space-y-1.5">
						<div className="h-6 w-3/4 rounded-md shimmer" />
						<div className="h-6 w-1/2 rounded-md shimmer" />
					</div>
				</div>
			)}

			{/* Auto-discovered selectable model list */}
			{hasDiscoveredList && (
				<div className="rounded-xl border border-border/70 bg-background/70 overflow-hidden">
					<div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 bg-muted/25 px-3 py-2">
						<div className="relative flex-1 min-w-[160px]">
							<Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground/70" />
							<input
								id={`custom-endpoint-model-search-${endpoint.id}`}
								type="text"
								value={searchQuery}
								onChange={(e) => setSearchQuery(e.target.value)}
								placeholder={`Filter ${selectableModels.length} available models…`}
								disabled={disabled}
								spellCheck={false}
								className="h-7 w-full rounded-md border border-border/70 bg-background pl-8 pr-2.5 font-mono text-[12px] text-foreground placeholder:text-muted-foreground/60 outline-none focus:border-primary"
							/>
						</div>

						<div className="flex items-center gap-2 text-[11px] text-muted-foreground">
							{discovery?.latencyMs !== undefined && (
								<span className="hidden sm:inline tabular-nums">
									{discovery.models.length} live · {discovery.latencyMs}ms
								</span>
							)}
							{discovery && discovery.models.length > 1 && (
								<button
									type="button"
									disabled={disabled}
									onClick={() => {
										const allSelected = discovery.models.every((m) =>
											endpoint.models.includes(m),
										);
										onChangeModels(
											allSelected
												? endpoint.models.filter(
														(m) => !discovery.models.includes(m),
													)
												: Array.from(
														new Set([...endpoint.models, ...discovery.models]),
													),
										);
									}}
									className="font-medium text-primary hover:underline cursor-pointer disabled:opacity-50"
								>
									{discovery.models.every((m) => endpoint.models.includes(m))
										? 'Deselect all'
										: 'Select all'}
								</button>
							)}
						</div>
					</div>

					<div className="max-h-48 overflow-y-auto divide-y divide-border/50 scrollbar-thin">
						{filteredDiscovered.length === 0 ? (
							<div className="px-3.5 py-3 text-[12px] text-muted-foreground flex items-center justify-between gap-2">
								<span>No listed model matches &ldquo;{searchQuery.trim()}&rdquo;.</span>
								{searchQuery.trim() && (
									<button
										type="button"
										disabled={disabled}
										onClick={() => addManualModel(searchQuery)}
										className="inline-flex items-center gap-1 font-medium text-primary hover:underline cursor-pointer shrink-0"
									>
										<Plus className="h-3 w-3" />
										<span>Use &ldquo;{searchQuery.trim()}&rdquo;</span>
									</button>
								)}
							</div>
						) : (
							filteredDiscovered.map((modelId) => {
								const checked = endpoint.models.includes(modelId);
								const isLive = discovery?.models.includes(modelId) ?? false;
								return (
									<button
										key={modelId}
										type="button"
										role="checkbox"
										aria-checked={checked}
										disabled={disabled}
										onClick={() => toggleModel(modelId)}
										className={cn(
											'flex w-full items-center justify-between gap-3 px-3.5 py-2 text-left transition-colors cursor-pointer',
											checked
												? 'bg-primary-subtle/70 text-foreground'
												: 'hover:bg-muted/40 text-foreground/85',
											'disabled:cursor-not-allowed disabled:opacity-55',
										)}
									>
										<span className="flex min-w-0 items-center gap-2.5">
											<span
												className={cn(
													'flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors',
													checked
														? 'border-primary bg-primary text-primary-foreground'
														: 'border-border bg-background',
												)}
											>
												{checked && <Check className="h-2.5 w-2.5" />}
											</span>
											<span className="truncate font-mono text-[12px]">
												{modelId}
											</span>
										</span>

										{!isLive && (
											<span className="shrink-0 rounded border border-border px-1.5 py-0 text-[10px] text-muted-foreground">
												saved
											</span>
										)}
									</button>
								);
							})
						)}
					</div>
				</div>
			)}

			{/* Fallback: manual search + custom entry when auto-listing failed or URL incomplete */}
			{!hasDiscoveredList && !(isDiscovering && !autoListFailed) && (
				<div className="space-y-2.5">
					{autoListFailed && (
						<div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-500/30 bg-amber-500/8 px-3 py-2 text-[11.5px] text-amber-800 dark:text-amber-300">
							<span>
								{discovery?.message
									? `${discovery.message} Search or add model IDs manually below.`
									: 'Could not auto-list models. Search or add model IDs manually below.'}
							</span>
							{canQuery && (
								<button
									type="button"
									onClick={onRefreshModels}
									disabled={disabled}
									className="font-medium underline underline-offset-2 cursor-pointer shrink-0"
								>
									Retry
								</button>
							)}
						</div>
					)}

					<div className="flex items-center gap-2">
						<div className="relative flex-1">
							<Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground/70" />
							<input
								id={`custom-endpoint-model-search-${endpoint.id}`}
								type="text"
								value={searchQuery}
								onChange={(e) => setSearchQuery(e.target.value)}
								onKeyDown={(e) => {
									if (e.key === 'Enter') {
										e.preventDefault();
										if (searchQuery.trim()) {
											addManualModel(searchQuery);
										}
									}
								}}
								placeholder="Search or enter model ID (e.g. mlx-community/Qwen2.5-7B-Instruct-4bit)"
								disabled={disabled}
								spellCheck={false}
								autoComplete="off"
								className={cn(
									settingsInputClass,
									'pl-8 font-mono text-[12.5px]',
								)}
							/>
						</div>
						<button
							type="button"
							onClick={() => addManualModel(searchQuery)}
							disabled={disabled || !searchQuery.trim()}
							className={cn(
								'inline-flex h-9 shrink-0 items-center gap-1 rounded-lg px-3 cursor-pointer',
								'border border-border bg-background text-[12px] font-medium text-foreground',
								'hover:border-primary-border hover:text-primary transition-colors duration-150',
								'disabled:cursor-not-allowed disabled:opacity-45',
							)}
						>
							<Plus className="h-3.5 w-3.5" />
							<span>Add</span>
						</button>
					</div>

					{/* Searchable quick suggestions when auto-listing failed or not started */}
					{manualSuggestions.length > 0 && (autoListFailed || searchQuery.trim().length > 0) && (
						<div className="flex flex-wrap items-center gap-1.5">
							<span className="text-[11px] text-muted-foreground mr-0.5">
								Quick add:
							</span>
							{manualSuggestions.slice(0, 5).map((suggestion) => (
								<button
									key={suggestion}
									type="button"
									disabled={disabled}
									onClick={() => addManualModel(suggestion)}
									className="inline-flex items-center gap-1 rounded-md border border-border/70 bg-muted/35 px-2 py-0.5 font-mono text-[11px] text-muted-foreground hover:border-primary-border hover:text-foreground cursor-pointer transition-colors"
								>
									<Plus className="h-2.5 w-2.5" />
									<span className="max-w-[220px] truncate">{suggestion}</span>
								</button>
							))}
						</div>
					)}

					{endpoint.models.length > 0 && (
						<div className="flex flex-wrap items-center gap-1.5">
							{endpoint.models.map((modelId) => (
								<span
									key={modelId}
									className="inline-flex items-center gap-1 rounded-md border border-border bg-muted/45 pl-2 pr-1 py-0.5 font-mono text-[11.5px] text-foreground"
								>
									<span className="max-w-[240px] truncate">{modelId}</span>
									<button
										type="button"
										onClick={() => toggleModel(modelId)}
										disabled={disabled}
										aria-label={`Remove ${modelId}`}
										className="flex h-4 w-4 items-center justify-center rounded text-muted-foreground hover:bg-background hover:text-destructive cursor-pointer transition-colors disabled:cursor-not-allowed disabled:opacity-50"
									>
										<X className="h-3 w-3" />
									</button>
								</span>
							))}
						</div>
					)}
				</div>
			)}

			{/* Optional secondary manual override even when auto-list succeeded */}
			{hasDiscoveredList && (
				<div>
					{!showManualOverride ? (
						<button
							type="button"
							onClick={() => setShowManualOverride(true)}
							className="text-[11px] text-muted-foreground hover:text-foreground underline underline-offset-2 cursor-pointer"
						>
							Add unlisted model ID manually
						</button>
					) : (
						<div className="pt-1 space-y-1.5">
							<div className="flex items-center justify-between">
								<span className="text-[11px] text-muted-foreground">
									Manual model entry
								</span>
								<button
									type="button"
									onClick={() => setShowManualOverride(false)}
									className="text-[11px] text-muted-foreground hover:text-foreground cursor-pointer"
								>
									Hide
								</button>
							</div>
							<ModelTagInput
								id={`custom-endpoint-models-${endpoint.id}`}
								value={endpoint.models}
								onChange={onChangeModels}
								placeholder="Type hidden model ID and press Enter"
								disabled={disabled}
							/>
						</div>
					)}
				</div>
			)}
		</div>
	);
}
