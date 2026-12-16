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
	EMPTY_ORG_AI_FORM,
	formFromOrgAiConfig,
	getModifiedProvidersRequiringVerification,
	hasIncompletePrivateLlmConfig,
	INITIAL_CLEARED_SECRETS,
	isOrgAiFormDirty,
	type OrgAiFormState,
} from '@/src/features/settings/lib/orgAiFormUtils';
import type {
	OrgAiConfigResponse,
	OrgAiTestProviderId,
	OrgAiTestResponse,
} from '@/src/features/settings/types/orgAiConfig';
import { useOrgAiConfigStore } from '@/src/stores/org/orgAiConfigStore';

type SaveFeedback = { type: 'success' | 'error'; message: string } | null;

const SECRET_CLEAR_TO_FIELD: Record<
	keyof ClearedSecrets,
	'openaiApiKey' | 'anthropicApiKey' | 'xaiApiKey' | 'privateLlmApiKey'
> = {
	openai: 'openaiApiKey',
	anthropic: 'anthropicApiKey',
	xai: 'xaiApiKey',
	privateKey: 'privateLlmApiKey',
};

function stripVerifiedProviders(
	prev: Partial<Record<OrgAiTestProviderId, boolean>>,
	fields: Array<keyof OrgAiFormState>,
): Partial<Record<OrgAiTestProviderId, boolean>> {
	const next = { ...prev };
	if (fields.includes('openaiApiKey')) delete next.openai;
	if (
		fields.includes('anthropicApiKey') ||
		fields.includes('anthropicBaseUrl')
	) {
		delete next.anthropic;
	}
	if (fields.includes('xaiApiKey')) delete next.xai;
	if (
		fields.includes('privateLlmBaseUrl') ||
		fields.includes('privateLlmModel') ||
		fields.includes('privateLlmApiKey')
	) {
		delete next.private;
	}
	if (
		fields.includes('embeddingProvider') ||
		fields.includes('privateEmbeddingBaseUrl') ||
		fields.includes('privateEmbeddingModel') ||
		fields.includes('privateLlmBaseUrl') ||
		fields.includes('privateLlmApiKey')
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
	const [testingProvider, setTestingProvider] =
		useState<OrgAiTestProviderId | null>(null);
	const [testResults, setTestResults] = useState<
		Partial<Record<OrgAiTestProviderId, OrgAiTestResponse>>
	>({});
	const [verifiedProviders, setVerifiedProviders] = useState<
		Partial<Record<OrgAiTestProviderId, boolean>>
	>({});

	const setSharedOrgConfig = useOrgAiConfigStore((s) => s.setConfig);
	const loadRequestIdRef = useRef(0);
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
	const pendingVerification = useMemo(
		() =>
			getModifiedProvidersRequiringVerification(config, form).filter(
				(provider) => !verifiedProviders[provider],
			),
		[config, form, verifiedProviders],
	);

	const patchForm = useCallback((partial: Partial<OrgAiFormState>) => {
		const fields = Object.keys(partial) as Array<keyof OrgAiFormState>;
		setSaveFeedback(null);
		setVerifiedProviders((prev) => stripVerifiedProviders(prev, fields));
		setForm((prev) => ({ ...prev, ...partial }));
	}, []);

	const handleSecretChange = useCallback(
		(
			field:
				| 'openaiApiKey'
				| 'anthropicApiKey'
				| 'xaiApiKey'
				| 'privateLlmApiKey',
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

	const handleTest = async (provider: OrgAiTestProviderId) => {
		setTestingProvider(provider);
		setTestResults((prev) => ({ ...prev, [provider]: undefined }));
		setVerifiedProviders((prev) => ({ ...prev, [provider]: false }));
		try {
			const res = await testOrgAiConfig(buildOrgAiTestPayload(provider, form));
			setTestResults((prev) => ({ ...prev, [provider]: res }));
			if (res.ok) {
				setVerifiedProviders((prev) => ({ ...prev, [provider]: true }));
			}
		} catch (err) {
			setTestResults((prev) => ({
				...prev,
				[provider]: {
					ok: false,
					provider,
					latency_ms: 0,
					detail:
						err instanceof Error ? err.message : 'Connection test failed.',
				},
			}));
		} finally {
			setTestingProvider(null);
		}
	};

	const handleSave = async (e: React.FormEvent) => {
		e.preventDefault();
		if (
			!isDirty ||
			saving ||
			reverting ||
			incompletePrivate ||
			pendingVerification.length > 0
		) {
			return;
		}
		setSaving(true);
		setSaveFeedback(null);
		setConfirmRevert(false);
		try {
			const updated = await updateOrgAiConfig(
				buildOrgAiUpdatePayload(form, cleared),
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
	};
}
