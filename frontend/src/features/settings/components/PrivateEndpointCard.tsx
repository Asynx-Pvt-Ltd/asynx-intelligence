'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, Plus, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
	type CustomEndpointFormItem,
	getCustomEndpointTestKey,
	type OrgAiTestKey,
} from '@/src/features/settings/lib/orgAiFormUtils';
import type { OrgAiTestResponse } from '@/src/features/settings/types/orgAiConfig';
import { cn } from '@/src/lib/utils';
import { ModelTagInput } from './ModelTagInput';
import {
	MaskedSecretInput,
	settingsInputClass,
	TestConnectionButton,
	TestResultFeedback,
} from './OrgAiProviderFields';
import { Card } from './SettingsPrimitives';

interface PrivateEndpointCardProps {
	endpoints: CustomEndpointFormItem[];
	disabled: boolean;
	testingEndpointId: string | null;
	testResults: Partial<Record<OrgAiTestKey, OrgAiTestResponse>>;
	onAddEndpoint: () => void;
	onRemoveEndpoint: (endpointId: string) => void;
	onUpdateEndpoint: (
		endpointId: string,
		partial: Partial<Pick<CustomEndpointFormItem, 'name' | 'baseUrl' | 'models'>>,
	) => void;
	onEndpointSecretChange: (endpointId: string, val: string) => void;
	onToggleClearEndpointKey: (endpointId: string) => void;
	onTestEndpoint: (endpointId: string) => void;
}

export function PrivateEndpointCard({
	endpoints,
	disabled,
	testingEndpointId,
	testResults,
	onAddEndpoint,
	onRemoveEndpoint,
	onUpdateEndpoint,
	onEndpointSecretChange,
	onToggleClearEndpointKey,
	onTestEndpoint,
}: PrivateEndpointCardProps) {
	const [open, setOpen] = useState(endpoints.length > 0);

	useEffect(() => {
		if (endpoints.length > 0) {
			setOpen(true);
		}
	}, [endpoints.length]);

	const handleAdd = () => {
		setOpen(true);
		onAddEndpoint();
	};

	const configuredCount = endpoints.filter(
		(ep) => ep.baseUrl.trim() && ep.models.length > 0,
	).length;

	return (
		<Card>
			<div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5">
				<button
					type="button"
					onClick={() => setOpen((prev) => !prev)}
					aria-expanded={open}
					className="flex items-center gap-2.5 text-left cursor-pointer group min-w-0 flex-1"
				>
					<ChevronDown
						className={cn(
							'h-4 w-4 text-muted-foreground shrink-0 transition-transform duration-200',
							open ? 'rotate-0' : '-rotate-90',
						)}
					/>
					<div className="min-w-0">
						<div className="flex flex-wrap items-center gap-2">
							<p className="text-[13px] font-medium text-foreground group-hover:text-primary transition-colors">
								Custom Endpoints
							</p>
							<span className="rounded border border-border bg-muted/50 px-1.5 py-0 text-[10px] font-medium text-muted-foreground">
								OpenAI-Compatible
							</span>
							{configuredCount > 0 && (
								<span className="rounded border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0 text-[10px] font-medium text-emerald-700 dark:text-emerald-400">
									{configuredCount} active
								</span>
							)}
						</div>
						<p className="mt-0.5 text-[11.5px] text-muted-foreground truncate">
							Add gateways, Azure proxies, vLLM, Ollama, or MLX clusters
						</p>
					</div>
				</button>

				<button
					type="button"
					onClick={handleAdd}
					disabled={disabled}
					className={cn(
						'inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-2.5 cursor-pointer',
						'border border-border bg-background text-[12px] font-medium text-foreground',
						'hover:border-primary-border hover:text-primary transition-colors duration-150',
						'disabled:cursor-not-allowed disabled:opacity-50',
					)}
				>
					<Plus className="h-3.5 w-3.5" />
					<span>Add endpoint</span>
				</button>
			</div>

			<AnimatePresence initial={false}>
				{open && (
					<motion.div
						initial={{ opacity: 0, height: 0 }}
						animate={{ opacity: 1, height: 'auto' }}
						exit={{ opacity: 0, height: 0 }}
						transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
						className="overflow-hidden border-t border-border"
					>
						{endpoints.length === 0 ? (
							<div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 text-[12px] text-muted-foreground">
								<span>
									No custom endpoints configured yet. Add an OpenAI-compatible
									endpoint to route models directly.
								</span>
								<button
									type="button"
									onClick={handleAdd}
									disabled={disabled}
									className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-[12px] font-medium text-foreground hover:border-primary-border hover:text-primary cursor-pointer transition-colors disabled:cursor-not-allowed disabled:opacity-50"
								>
									<Plus className="h-3.5 w-3.5" />
									<span>Add endpoint</span>
								</button>
							</div>
						) : (
							<>
								<div className="divide-y divide-border">
									<AnimatePresence initial={false}>
										{endpoints.map((ep, idx) => {
											const testKey = getCustomEndpointTestKey(ep.id);
											const canTest =
												!disabled &&
												Boolean(ep.baseUrl.trim()) &&
												ep.models.length > 0 &&
												!(ep.clearedKey && !ep.apiKey.trim());

											return (
												<motion.div
													key={ep.id}
													initial={{ opacity: 0, height: 0 }}
													animate={{ opacity: 1, height: 'auto' }}
													exit={{ opacity: 0, height: 0 }}
													transition={{
														duration: 0.2,
														ease: [0.22, 1, 0.36, 1],
													}}
													className="overflow-hidden"
												>
													<div className="px-5 py-4 space-y-3.5">
														<div className="flex flex-wrap items-end justify-between gap-2.5">
															<div className="min-w-[200px] flex-1">
																<label
																	htmlFor={`custom-endpoint-name-${ep.id}`}
																	className="block text-[12px] font-medium text-foreground mb-1"
																>
																	Label{' '}
																	<span className="font-normal text-muted-foreground">
																		(optional)
																	</span>
																</label>
																<input
																	id={`custom-endpoint-name-${ep.id}`}
																	type="text"
																	value={ep.name}
																	onChange={(e) =>
																		onUpdateEndpoint(ep.id, {
																			name: e.target.value,
																		})
																	}
																	placeholder={`e.g. Mac Studio MLX${endpoints.length > 1 ? ` #${idx + 1}` : ''}`}
																	disabled={disabled}
																	className={settingsInputClass}
																/>
															</div>

															<div className="flex items-center gap-1.5 shrink-0 pb-0.5">
																<TestConnectionButton
																	testing={testingEndpointId === ep.id}
																	disabled={!canTest}
																	onClick={() => onTestEndpoint(ep.id)}
																/>
																<button
																	type="button"
																	onClick={() => onRemoveEndpoint(ep.id)}
																	disabled={disabled}
																	title="Remove endpoint"
																	aria-label={`Remove ${ep.name.trim() || `Custom Endpoint ${idx + 1}`}`}
																	className={cn(
																		'inline-flex h-8 items-center gap-1 rounded-lg px-2.5 cursor-pointer',
																		'border border-border bg-background text-[12px] font-medium text-muted-foreground',
																		'hover:border-destructive/40 hover:text-destructive transition-colors duration-150',
																		'disabled:cursor-not-allowed disabled:opacity-50',
																	)}
																>
																	<Trash2 className="h-3.5 w-3.5" />
																	<span>Remove</span>
																</button>
															</div>
														</div>

														<div>
															<label
																htmlFor={`custom-endpoint-url-${ep.id}`}
																className="block text-[12px] font-medium text-foreground mb-1"
															>
																Base URL
															</label>
															<input
																id={`custom-endpoint-url-${ep.id}`}
																type="url"
																value={ep.baseUrl}
																onChange={(e) =>
																	onUpdateEndpoint(ep.id, {
																		baseUrl: e.target.value,
																	})
																}
																placeholder="https://llm.internal/v1"
																disabled={disabled}
																className={cn(
																	settingsInputClass,
																	'font-mono text-[12.5px]',
																)}
															/>
														</div>

														<div>
															<label
																htmlFor={`custom-endpoint-models-${ep.id}`}
																className="block text-[12px] font-medium text-foreground mb-1"
															>
																Model ID(s)
															</label>
															<ModelTagInput
																id={`custom-endpoint-models-${ep.id}`}
																value={ep.models}
																onChange={(models) =>
																	onUpdateEndpoint(ep.id, { models })
																}
																placeholder="llama-3.3-70b-instruct"
																disabled={disabled}
															/>
														</div>

														<MaskedSecretInput
															id={`custom-endpoint-key-${ep.id}`}
															label="Bearer Token (optional)"
															value={ep.apiKey}
															onChange={(val) =>
																onEndpointSecretChange(ep.id, val)
															}
															maskedValue={ep.apiKeyMasked}
															markedForClear={ep.clearedKey}
															onToggleClear={() =>
																onToggleClearEndpointKey(ep.id)
															}
															placeholder="Optional bearer token"
															disabled={disabled}
															compact
														/>

														<TestResultFeedback result={testResults[testKey]} />
													</div>
												</motion.div>
											);
										})}
									</AnimatePresence>
								</div>

								<div className="border-t border-border bg-muted/15 px-5 py-2.5 flex items-center justify-end">
									<button
										type="button"
										onClick={handleAdd}
										disabled={disabled}
										className={cn(
											'inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 cursor-pointer',
											'text-[12px] font-medium text-primary hover:bg-primary-subtle transition-colors',
											'disabled:cursor-not-allowed disabled:opacity-50',
										)}
									>
										<Plus className="h-3.5 w-3.5" />
										<span>Add endpoint</span>
									</button>
								</div>
							</>
						)}
					</motion.div>
				)}
			</AnimatePresence>
		</Card>
	);
}
