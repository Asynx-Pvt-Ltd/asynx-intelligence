'use client';

import { useCallback, useEffect, useRef, useState, type MutableRefObject } from 'react';
import { discoverEndpointModels } from '@/src/features/settings/lib/orgAiConfigClient';
import type { CustomEndpointFormItem } from '@/src/features/settings/lib/orgAiFormUtils';

export const PRIVATE_EMBEDDING_DISCOVERY_KEY = '__private_embedding__';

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

function getDiscoverySignature(
	baseUrl: string,
	apiKey: string,
	clearedKey: boolean,
): string {
	return `${baseUrl.trim()}|${clearedKey ? '__cleared__' : apiKey.trim()}`;
}

function findSameOriginEndpoint(
	baseUrl: string,
	endpoints: CustomEndpointFormItem[],
): CustomEndpointFormItem | undefined {
	try {
		const origin = new URL(baseUrl.trim()).origin;
		return endpoints.find((ep) => {
			if (!ep.baseUrl.trim()) return false;
			try {
				return new URL(ep.baseUrl.trim()).origin === origin;
			} catch {
				return false;
			}
		});
	} catch {
		return undefined;
	}
}

/**
 * Manages `/models` auto-discovery state and request deduplication for custom and embedding endpoints.
 */
export function useEndpointDiscovery(
	endpointsRef: MutableRefObject<CustomEndpointFormItem[]>,
) {
	const [discoveryByEndpointId, setDiscoveryByEndpointId] = useState<
		Record<string, EndpointModelDiscoveryState>
	>({});
	const discoveryRef = useRef<Record<string, EndpointModelDiscoveryState>>({});
	const discoverySeqRef = useRef<Record<string, number>>({});

	useEffect(() => {
		discoveryRef.current = discoveryByEndpointId;
	}, [discoveryByEndpointId]);

	const resetDiscovery = useCallback(() => {
		setDiscoveryByEndpointId({});
		discoverySeqRef.current = {};
	}, []);

	const removeEndpointDiscovery = useCallback((key: string) => {
		setDiscoveryByEndpointId((prev) => {
			if (!prev[key]) return prev;
			const next = { ...prev };
			delete next[key];
			return next;
		});
	}, []);

	const discoverUrlModels = useCallback(
		async (
			key: string,
			params: {
				baseUrl: string;
				apiKey?: string;
				clearedKey?: boolean;
				endpointId?: string;
			},
			force = false,
		) => {
			if (!isDiscoverableEndpointUrl(params.baseUrl)) {
				removeEndpointDiscovery(key);
				return;
			}

			const signature = getDiscoverySignature(
				params.baseUrl,
				params.apiKey ?? '',
				Boolean(params.clearedKey),
			);
			const existing = discoveryRef.current[key];
			if (
				!force &&
				existing?.queriedSignature === signature &&
				(existing.loading || existing.ok !== null)
			) {
				return;
			}

			const seq = (discoverySeqRef.current[key] ?? 0) + 1;
			discoverySeqRef.current[key] = seq;

			setDiscoveryByEndpointId((prev) => ({
				...prev,
				[key]: {
					loading: true,
					ok: prev[key]?.ok ?? null,
					models: prev[key]?.models ?? [],
					message: null,
					latencyMs: prev[key]?.latencyMs,
					queriedSignature: signature,
				},
			}));

			try {
				const res = await discoverEndpointModels({
					endpoint_id: params.endpointId,
					base_url: params.baseUrl.trim(),
					api_key: params.clearedKey
						? ''
						: params.apiKey?.trim() || null,
				});
				if (discoverySeqRef.current[key] !== seq) return;
				setDiscoveryByEndpointId((prev) => ({
					...prev,
					[key]: {
						loading: false,
						ok: res.ok,
						models: res.models,
						message: res.message,
						latencyMs: res.latency_ms,
						queriedSignature: signature,
					},
				}));
			} catch (err) {
				if (discoverySeqRef.current[key] !== seq) return;
				setDiscoveryByEndpointId((prev) => ({
					...prev,
					[key]: {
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
		[removeEndpointDiscovery],
	);

	const discoverCustomEndpointModels = useCallback(
		async (endpointId: string, force = false) => {
			const ep = endpointsRef.current.find((item) => item.id === endpointId);
			if (!ep) {
				removeEndpointDiscovery(endpointId);
				return;
			}
			await discoverUrlModels(
				endpointId,
				{
					baseUrl: ep.baseUrl,
					apiKey: ep.apiKey,
					clearedKey: ep.clearedKey,
					endpointId: ep.id,
				},
				force,
			);
		},
		[endpointsRef, discoverUrlModels, removeEndpointDiscovery],
	);

	const discoverEmbeddingModels = useCallback(
		async (baseUrl: string, force = false) => {
			const matchedEp = findSameOriginEndpoint(baseUrl, endpointsRef.current);
			await discoverUrlModels(
				PRIVATE_EMBEDDING_DISCOVERY_KEY,
				{
					baseUrl,
					apiKey: matchedEp?.apiKey,
					clearedKey: matchedEp?.clearedKey,
					endpointId: matchedEp?.id,
				},
				force,
			);
		},
		[endpointsRef, discoverUrlModels],
	);

	return {
		discoveryByEndpointId,
		resetDiscovery,
		removeEndpointDiscovery,
		discoverCustomEndpointModels,
		discoverEmbeddingModels,
	};
}
