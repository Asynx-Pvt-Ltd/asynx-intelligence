'use client';

import { useOrganization } from '@clerk/nextjs';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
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
import {
	reconcileActiveModelWithConfig,
	useOrgAiConfigStore,
} from '@/src/stores/org/orgAiConfigStore';
import {
	type EndpointModelDiscoveryState,
	isDiscoverableEndpointUrl,
	PRIVATE_EMBEDDING_DISCOVERY_KEY,
	useEndpointDiscovery,
} from './useEndpointDiscovery';

export { isDiscoverableEndpointUrl, type EndpointModelDiscoveryState };

type SaveFeedback = { type: 'success' | 'error'; message: string } | null;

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

	const setSharedOrgConfig = useOrgAiConfigStore((s) => s.setConfig);
	const loadRequestIdRef = useRef(0);
	const endpointsRef = useRef<CustomEndpointFormItem[]>([]);
	useEffect(() => {
		endpointsRef.current = form.customEndpoints;
	}, [form.customEndpoints]);
	const {
		discoveryByEndpointId,
		resetDiscovery,
		removeEndpointDiscovery,
		discoverCustomEndpointModels,
		discoverEmbeddingModels,
	} = useEndpointDiscovery(endpointsRef);
	const embeddingDiscovery =
		discoveryByEndpointId[PRIVATE_EMBEDDING_DISCOVERY_KEY];
	const isAdmin = config
		? config.is_admin
		: membership?.role === 'org:admin';

	const loadConfig = useCallback(async () => {
		const requestId = ++loadRequestIdRef.current;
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

	const [prevOrgScope, setPrevOrgScope] = useState<string | null | undefined>(
		undefined,
	);
	if (prevOrgScope !== orgId) {
		setPrevOrgScope(orgId);
		setTestResults({});
		setVerifiedProviders({});
		setSaveFeedback(null);
		setLoadError(null);
		setConfirmRevert(false);
		setConfig(null);
		setForm(EMPTY_ORG_AI_FORM);
		setCleared(INITIAL_CLEARED_SECRETS);
		setLoading(Boolean(orgId));
	}

	useEffect(() => {
		resetDiscovery();
		if (!isLoaded || !orgId) return;
		void loadConfig();
		return () => {
			loadRequestIdRef.current += 1;
		};
	}, [isLoaded, orgId, loadConfig, resetDiscovery]);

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
		removeEndpointDiscovery(endpointId);
		setForm((prev) => ({
			...prev,
			customEndpoints: prev.customEndpoints.filter((ep) => ep.id !== endpointId),
		}));
	}, [removeEndpointDiscovery]);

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
			reconcileActiveModelWithConfig(updated);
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
			reconcileActiveModelWithConfig(updated);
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
		embeddingDiscovery,
		discoverCustomEndpointModels,
		discoverEmbeddingModels,
		handleTest,
		handleSave,
		handleRevertToSandbox,
	};
}
