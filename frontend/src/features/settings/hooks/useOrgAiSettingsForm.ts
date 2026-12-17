'use client';

import { useOrganization } from '@clerk/nextjs';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
	discoverEndpointModels,
	getOrgAiConfig,
	resetOrgAiConfig,
	testOrgAiConfig,
	updateOrgAiConfig,
} from '@/src/features/settings/lib/orgAiConfigClient';
import {
	buildOrgAiTestPayload,
	buildOrgAiUpdatePayload,
	type ClearedSecrets,
	createEmptyCustomEndpoint,
	type CustomEndpointFormItem,
	EMPTY_ORG_AI_FORM,
	formFromOrgAiConfig,
	getCustomEndpointTestKey,
	getDuplicateCustomModelIds,
	getIncompleteModelProviders,
	getModifiedProvidersRequiringVerification,
	hasIncompletePrivateLlmConfig,
	INITIAL_CLEARED_SECRETS,
	isOrgAiFormDirty,
	type OrgAiFormState,
	type OrgAiTestKey,
} from '@/src/features/settings/lib/orgAiFormUtils';
import type {
	OrgAiConfigResponse,
	OrgAiTestProviderId,
	OrgAiTestResponse,
} from '@/src/features/settings/types/orgAiConfig';
import { useOrgAiConfigStore } from '@/src/stores/org/orgAiConfigStore';

type SaveFeedback = { type: 'success' | 'error'; message: string } | null;

export interface EndpointModelDiscoveryState {
	loading: boolean;
	ok: boolean | null;
	models: string[];
	message: string | null;
	latencyMs?: number;
	queriedSignature?: string;
}

export function isDiscoverableEndpointUrl(rawUrl: string): boolean {
	const trimmed = rawUrl.trim();
	if (!trimmed) return false;
	try {
		const parsed = new URL(trimmed);
		if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
			return false;
		}
		const host = parsed.hostname.toLowerCase();
		return host === 'localhost' || host.includes('.');
	} catch {
		return false;
	}
}

function getEndpointDiscoverySignature(ep: CustomEndpointFormItem): string {
	return `${ep.baseUrl.trim()}|${ep.clearedKey ? '__cleared__' : ep.apiKey.trim()}`;
}

const SECRET_CLEAR_TO_FIELD: Record<
	keyof ClearedSecrets,
	'openaiApiKey' | 'anthropicApiKey' | 'xaiApiKey'
> = {
	openai: 'openaiApiKey',
	anthropic: 'anthropicApiKey',
	xai: 'xaiApiKey',
};

function stripVerifiedProviders(
	prev: Partial<Record<OrgAiTestKey, boolean>>,
	fields: Array<keyof OrgAiFormState>,
): Partial<Record<OrgAiTestKey, boolean>> {
	const next = { ...prev };
	if (fields.includes('openaiApiKey') || fields.includes('openaiModel')) {
		delete next.openai;
	}
	if (
		fields.includes('anthropicApiKey') ||
		fields.includes('anthropicBaseUrl') ||
		fields.includes('anthropicModel')
	) {
		delete next.anthropic;
	}
	if (fields.includes('xaiApiKey') || fields.includes('xaiModel')) {
		delete next.xai;
	}
	if (
		fields.includes('embeddingProvider') ||
		fields.includes('privateEmbeddingBaseUrl') ||
		fields.includes('privateEmbeddingModel')
	) {
		delete next.private_embedding;
	}
	return next;
}

export function useOrgAiSettingsForm() {
	const { organization, membership, isLoaded } = useOrganization();
	const orgId = organization?.id ?? null;

	const [config, setConfig] = useState<OrgAiConfigResponse | null>(null);
	const [form, setForm] = useState<OrgAiFormState>(EMPTY_ORG_AI_FORM);
	const [cleared, setCleared] = useState<ClearedSecrets>(
		INITIAL_CLEARED_SECRETS,
	);
	const [loading, setLoading] = useState(true);
	const [loadError, setLoadError] = useState<string | null>(null);
	const [saving, setSaving] = useState(false);
	const [reverting, setReverting] = useState(false);
	const [confirmRevert, setConfirmRevert] = useState(false);
	const [saveFeedback, setSaveFeedback] = useState<SaveFeedback>(null);
	const [testingKey, setTestingKey] = useState<OrgAiTestKey | null>(null);
	const [testResults, setTestResults] = useState<
		Partial<Record<OrgAiTestKey, OrgAiTestResponse>>
	>({});
	const [verifiedProviders, setVerifiedProviders] = useState<
		Partial<Record<OrgAiTestKey, boolean>>
	>({});
	const [discoveryByEndpointId, setDiscoveryByEndpointId] = useState<
		Record<string, EndpointModelDiscoveryState>
	>({});

	const setSharedOrgConfig = useOrgAiConfigStore((s) => s.setConfig);
	const loadRequestIdRef = useRef(0);
	const endpointsRef = useRef<CustomEndpointFormItem[]>([]);
	endpointsRef.current = form.customEndpoints;
	const discoveryRef = useRef<Record<string, EndpointModelDiscoveryState>>({});
	discoveryRef.current = discoveryByEndpointId;
	const discoverySeqRef = useRef<Record<string, number>>({});
	const isAdmin = config
		? config.is_admin
		: membership?.role === 'org:admin';

	const loadConfig = useCallback(async () => {
		const requestId = ++loadRequestIdRef.current;
		setLoading(true);
		setLoadError(null);
		try {
			const data = await getOrgAiConfig();
			if (loadRequestIdRef.current !== requestId) return;
			setConfig(data);
			setSharedOrgConfig(data, orgId);
			setForm(formFromOrgAiConfig(data));
			setCleared(INITIAL_CLEARED_SECRETS);
			setVerifiedProviders({});
		} catch (err) {
			if (loadRequestIdRef.current !== requestId) return;
			setLoadError(
				err instanceof Error
					? err.message
					: 'Unable to load organization AI provider settings.',
			);
		} finally {
			if (loadRequestIdRef.current === requestId) setLoading(false);
		}
	}, [orgId, setSharedOrgConfig]);

	useEffect(() => {
		setTestResults({});
		setVerifiedProviders({});
		setDiscoveryByEndpointId({});
		discoverySeqRef.current = {};
		setSaveFeedback(null);
		setLoadError(null);
		setConfirmRevert(false);
		setConfig(null);
		setForm(EMPTY_ORG_AI_FORM);
		setCleared(INITIAL_CLEARED_SECRETS);

		if (!isLoaded || !orgId) return;
		void loadConfig();
		return () => {
			loadRequestIdRef.current += 1;
		};
	}, [isLoaded, orgId, loadConfig]);

	const isDirty = useMemo(
		() => isOrgAiFormDirty(config, form, cleared),
		[config, form, cleared],
	);
	const incompletePrivate = useMemo(
		() => hasIncompletePrivateLlmConfig(form),
		[form],
	);
	const duplicateCustomModels = useMemo(
		() => getDuplicateCustomModelIds(form),
		[form],
	);
	const incompleteModels = useMemo(
		() => getIncompleteModelProviders(config, form, cleared),
		[config, form, cleared],
	);
	const pendingVerification = useMemo(
		() =>
			getModifiedProvidersRequiringVerification(config, form).filter(
				(key) => !verifiedProviders[key],
			),
		[config, form, verifiedProviders],
	);

	const testingProvider: OrgAiTestProviderId | null = useMemo(() => {
		if (!testingKey) return null;
		if (testingKey.startsWith('private:')) return 'private';
		return testingKey as OrgAiTestProviderId;
	}, [testingKey]);

	const testingEndpointId: string | null = useMemo(() => {
		if (!testingKey || !testingKey.startsWith('private:')) return null;
		return testingKey.slice('private:'.length);
	}, [testingKey]);

	const patchForm = useCallback((partial: Partial<OrgAiFormState>) => {
		const fields = Object.keys(partial) as Array<keyof OrgAiFormState>;
		setSaveFeedback(null);
		setVerifiedProviders((prev) => stripVerifiedProviders(prev, fields));
		setForm((prev) => ({ ...prev, ...partial }));
	}, []);

	const handleSecretChange = useCallback(
		(
			field: 'openaiApiKey' | 'anthropicApiKey' | 'xaiApiKey',
			clearKey: keyof ClearedSecrets,
			val: string,
		) => {
			setSaveFeedback(null);
			setVerifiedProviders((prev) => stripVerifiedProviders(prev, [field]));
			setCleared((prev) => ({ ...prev, [clearKey]: false }));
			setForm((prev) => ({ ...prev, [field]: val }));
		},
		[],
	);

	const toggleCleared = useCallback((key: keyof ClearedSecrets) => {
		setSaveFeedback(null);
		setVerifiedProviders((prev) =>
			stripVerifiedProviders(prev, [SECRET_CLEAR_TO_FIELD[key]]),
		);
		setCleared((prev) => ({ ...prev, [key]: !prev[key] }));
	}, []);

	const addCustomEndpoint = useCallback(() => {
		setSaveFeedback(null);
		setForm((prev) => ({
			...prev,
			customEndpoints: [...prev.customEndpoints, createEmptyCustomEndpoint()],
		}));
	}, []);

	const removeCustomEndpoint = useCallback((endpointId: string) => {
		const testKey = getCustomEndpointTestKey(endpointId);
		setSaveFeedback(null);
		setVerifiedProviders((prev) => {
			const next = { ...prev };
			delete next[testKey];
			return next;
		});
		setTestResults((prev) => {
			const next = { ...prev };
			delete next[testKey];
			return next;
		});
		setDiscoveryByEndpointId((prev) => {
			const next = { ...prev };
			delete next[endpointId];
			return next;
		});
		setForm((prev) => ({
			...prev,
			customEndpoints: prev.customEndpoints.filter((ep) => ep.id !== endpointId),
		}));
	}, []);

	const updateCustomEndpoint = useCallback(
		(
			endpointId: string,
			partial: Partial<Pick<CustomEndpointFormItem, 'name' | 'baseUrl' | 'models'>>,
		) => {
			setSaveFeedback(null);
			if (partial.baseUrl !== undefined || partial.models !== undefined) {
				const testKey = getCustomEndpointTestKey(endpointId);
				setVerifiedProviders((prev) => {
					const next = { ...prev };
					delete next[testKey];
					if (partial.baseUrl !== undefined) {
						delete next.private_embedding;
					}
					return next;
				});
			}
			setForm((prev) => ({
				...prev,
				customEndpoints: prev.customEndpoints.map((ep) =>
					ep.id === endpointId ? { ...ep, ...partial } : ep,
				),
			}));
		},
		[],
	);

	const handleCustomEndpointSecretChange = useCallback(
		(endpointId: string, val: string) => {
			const testKey = getCustomEndpointTestKey(endpointId);
			setSaveFeedback(null);
			setVerifiedProviders((prev) => {
				const next = { ...prev };
				delete next[testKey];
				delete next.private_embedding;
				return next;
			});
			setForm((prev) => ({
				...prev,
				customEndpoints: prev.customEndpoints.map((ep) =>
					ep.id === endpointId
						? { ...ep, apiKey: val, clearedKey: false }
						: ep,
				),
			}));
		},
		[],
	);

	const toggleClearCustomEndpointKey = useCallback((endpointId: string) => {
		const testKey = getCustomEndpointTestKey(endpointId);
		setSaveFeedback(null);
		setVerifiedProviders((prev) => {
			const next = { ...prev };
			delete next[testKey];
			delete next.private_embedding;
			return next;
		});
		setForm((prev) => ({
			...prev,
			customEndpoints: prev.customEndpoints.map((ep) =>
				ep.id === endpointId ? { ...ep, clearedKey: !ep.clearedKey } : ep,
			),
		}));
	}, []);

	const handleTest = async (testKey: OrgAiTestKey) => {
		setTestingKey(testKey);
		setTestResults((prev) => ({ ...prev, [testKey]: undefined }));
		setVerifiedProviders((prev) => ({ ...prev, [testKey]: false }));
		try {
			const res = await testOrgAiConfig(buildOrgAiTestPayload(testKey, form));
			setTestResults((prev) => ({ ...prev, [testKey]: res }));
			if (res.ok) {
				setVerifiedProviders((prev) => ({ ...prev, [testKey]: true }));
			}
		} catch (err) {
			setTestResults((prev) => ({
				...prev,
				[testKey]: {
					ok: false,
					provider: testKey.startsWith('private:') ? 'private' : testKey,
					latency_ms: 0,
					detail:
						err instanceof Error ? err.message : 'Connection test failed.',
				},
			}));
		} finally {
			setTestingKey(null);
		}
	};

	const discoverCustomEndpointModels = useCallback(
		async (endpointId: string, force = false) => {
			const ep = endpointsRef.current.find((item) => item.id === endpointId);
			if (!ep || !isDiscoverableEndpointUrl(ep.baseUrl)) {
				setDiscoveryByEndpointId((prev) => {
					if (!prev[endpointId]) return prev;
					const next = { ...prev };
					delete next[endpointId];
					return next;
				});
				return;
			}

			const signature = getEndpointDiscoverySignature(ep);
			const existing = discoveryRef.current[endpointId];
			if (
				!force &&
				existing?.queriedSignature === signature &&
				(existing.loading || existing.ok !== null)
			) {
				return;
			}

			const seq = (discoverySeqRef.current[endpointId] ?? 0) + 1;
			discoverySeqRef.current[endpointId] = seq;

			setDiscoveryByEndpointId((prev) => ({
				...prev,
				[endpointId]: {
					loading: true,
					ok: prev[endpointId]?.ok ?? null,
					models: prev[endpointId]?.models ?? [],
					message: null,
					latencyMs: prev[endpointId]?.latencyMs,
					queriedSignature: signature,
				},
			}));

			try {
				const res = await discoverEndpointModels({
					endpoint_id: ep.id,
					base_url: ep.baseUrl.trim(),
					api_key: ep.clearedKey ? '' : ep.apiKey.trim() || null,
				});
				if (discoverySeqRef.current[endpointId] !== seq) return;
				setDiscoveryByEndpointId((prev) => ({
					...prev,
					[endpointId]: {
						loading: false,
						ok: res.ok,
						models: res.models,
						message: res.message,
						latencyMs: res.latency_ms,
						queriedSignature: signature,
					},
				}));
			} catch (err) {
				if (discoverySeqRef.current[endpointId] !== seq) return;
				setDiscoveryByEndpointId((prev) => ({
					...prev,
					[endpointId]: {
						loading: false,
						ok: false,
						models: [],
						message:
							err instanceof Error
								? err.message
								: 'Could not query endpoint models.',
						queriedSignature: signature,
					},
				}));
			}
		},
		[],
	);

	const handleSave = async (e: React.FormEvent) => {
		e.preventDefault();
		if (
			!isDirty ||
			saving ||
			reverting ||
			incompletePrivate ||
			duplicateCustomModels.length > 0 ||
			incompleteModels.length > 0 ||
			pendingVerification.length > 0
		) {
			return;
		}
		setSaving(true);
		setSaveFeedback(null);
		setConfirmRevert(false);
		try {
			const updated = await updateOrgAiConfig(
				buildOrgAiUpdatePayload(form, cleared, config),
			);
			setConfig(updated);
			setSharedOrgConfig(updated, orgId);
			setForm(formFromOrgAiConfig(updated));
			setCleared(INITIAL_CLEARED_SECRETS);
			setVerifiedProviders({});
			setSaveFeedback({
				type: 'success',
				message: 'Organization provider settings verified and saved.',
			});
		} catch (err) {
			setSaveFeedback({
				type: 'error',
				message:
					err instanceof Error
						? err.message
						: 'Failed to save provider settings.',
			});
		} finally {
			setSaving(false);
		}
	};

	const handleRevertToSandbox = async () => {
		if (!confirmRevert) {
			setConfirmRevert(true);
			return;
		}
		setReverting(true);
		setSaveFeedback(null);
		try {
			const updated = await resetOrgAiConfig();
			setConfig(updated);
			setSharedOrgConfig(updated, orgId);
			setForm(formFromOrgAiConfig(updated));
			setCleared(INITIAL_CLEARED_SECRETS);
			setTestResults({});
			setVerifiedProviders({});
			setConfirmRevert(false);
			setSaveFeedback({
				type: 'success',
				message: 'Reverted to Managed Evaluation Sandbox.',
			});
		} catch (err) {
			setSaveFeedback({
				type: 'error',
				message:
					err instanceof Error ? err.message : 'Failed to revert to sandbox.',
			});
		} finally {
			setReverting(false);
		}
	};

	return {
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
		testingKey,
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
		discoverCustomEndpointModels,
		handleTest,
		handleSave,
		handleRevertToSandbox,
	};
}
