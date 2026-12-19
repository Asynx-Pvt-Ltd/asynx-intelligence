'use client';

import { useAuth } from '@clerk/nextjs';
import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { createConversation } from '@/src/features/chat/lib/chatHistory';
import {
	createDepartment,
	deleteVaultDocument,
	getDepartments,
	getRagCapabilities,
	getVaultDocuments,
	seedDemoVault,
	updateVaultDocument,
} from '@/src/features/documents/lib/ragClient';
import type {
	CreateDepartmentPayload,
	Department,
	DocumentVisibility,
	OrgDocument,
	RagCapabilities,
} from '@/src/features/documents/types/documentTypes';
import { useDefaultModelPreference } from '@/src/hooks/useDefaultModelPreference';
import { useChatStore } from '@/src/stores/chat/chatStore';
import { useChatThreadStore } from '@/src/stores/chat/chatThreadStore';
import { resolveOrgChatModel } from '@/src/stores/org/orgAiConfigStore';

interface UseVaultDocumentsOptions {
	resetQueue: () => void;
}

export function useVaultDocuments({ resetQueue }: UseVaultDocumentsOptions) {
	const router = useRouter();
	const searchParams = useSearchParams();
	const initialQuery = searchParams.get('q') ?? '';
	const { isLoaded, isSignedIn, orgId } = useAuth();
	const { defaultModel } = useDefaultModelPreference();

	const [capabilities, setCapabilities] = useState<RagCapabilities | null>(
		null,
	);
	const [isLoadingCapabilities, setIsLoadingCapabilities] = useState(false);

	const [departments, setDepartments] = useState<Department[]>([]);
	const [selectedDepartmentId, setSelectedDepartmentId] = useState<
		string | null
	>(null);
	const [uploadDepartmentId, setUploadDepartmentId] = useState<string>('');

	const [documents, setDocuments] = useState<OrgDocument[]>([]);
	const [totalDocuments, setTotalDocuments] = useState<number>(0);
	const [isLoadingDocs, setIsLoadingDocs] = useState(true);
	const [loadError, setLoadError] = useState<string | null>(null);

	const [searchQuery, setSearchQuery] = useState(initialQuery);
	const [debouncedQuery, setDebouncedQuery] = useState(initialQuery);
	const [statusFilter, setStatusFilter] = useState<string>('all');

	const [isSeedingDemo, setIsSeedingDemo] = useState(false);
	const [actionError, setActionError] = useState<string | null>(null);
	const [isStartingChatId, setIsStartingChatId] = useState<string | null>(null);
	const [deletingId, setDeletingId] = useState<string | null>(null);
	const [updatingId, setUpdatingId] = useState<string | null>(null);
	const [metaTick, setMetaTick] = useState(0);
	const [docsTick, setDocsTick] = useState(0);

	const bumpConversationsDirty = useChatStore((s) => s.bumpConversationsDirty);
	const setPendingPrompt = useChatStore((s) => s.setPendingPrompt);

	const qParam = searchParams.get('q');
	const [prevQParam, setPrevQParam] = useState(qParam);
	if (prevQParam !== qParam) {
		setPrevQParam(qParam);
		if (qParam !== null) {
			setSearchQuery(qParam);
			setDebouncedQuery(qParam.trim());
		}
	}

	const [prevOrgId, setPrevOrgId] = useState(orgId);
	if (prevOrgId !== orgId) {
		setPrevOrgId(orgId);
		setSelectedDepartmentId(null);
		setUploadDepartmentId('');
		setActionError(null);
	}

	const authScope = `${isLoaded}:${isSignedIn}:${orgId ?? ''}`;
	const [prevAuthLoaded, setPrevAuthLoaded] = useState(authScope);
	if (prevAuthLoaded !== authScope) {
		setPrevAuthLoaded(authScope);
		if (!isLoaded || !isSignedIn || !orgId) {
			setIsLoadingDocs(!isLoaded);
		}
	}

	useEffect(() => {
		const timer = window.setTimeout(() => {
			setDebouncedQuery(searchQuery.trim());
		}, 220);
		return () => window.clearTimeout(timer);
	}, [searchQuery]);

	useEffect(() => {
		if (!isLoaded || !isSignedIn || !orgId) return;
		let cancelled = false;
		void (async () => {
			await Promise.resolve();
			if (cancelled) return;
			setIsLoadingCapabilities(true);
			try {
				const [caps, depts] = await Promise.all([
					getRagCapabilities().catch(() => null),
					getDepartments().catch(() => [] as Department[]),
				]);
				if (cancelled) return;
				if (caps) setCapabilities(caps);
				setDepartments(depts);
			} finally {
				if (!cancelled) setIsLoadingCapabilities(false);
			}
		})();
		return () => {
			cancelled = true;
		};
	}, [isLoaded, isSignedIn, orgId, metaTick]);

	useEffect(() => {
		if (!isLoaded || !isSignedIn || !orgId) return;
		let cancelled = false;
		void (async () => {
			await Promise.resolve();
			if (cancelled) return;
			setIsLoadingDocs(true);
			setLoadError(null);
			try {
				const res = await getVaultDocuments({
					q: debouncedQuery || undefined,
					department_id: selectedDepartmentId ?? undefined,
					status: statusFilter !== 'all' ? statusFilter : undefined,
				});
				if (cancelled) return;
				setDocuments(res.documents);
				setTotalDocuments(res.total);
			} catch (err) {
				if (cancelled) return;
				setLoadError(
					err instanceof Error
						? err.message
						: 'Unable to load vault documents.',
				);
			} finally {
				if (!cancelled) setIsLoadingDocs(false);
			}
		})();
		return () => {
			cancelled = true;
		};
	}, [
		isLoaded,
		isSignedIn,
		orgId,
		debouncedQuery,
		selectedDepartmentId,
		statusFilter,
		docsTick,
	]);

	useEffect(() => {
		resetQueue();
	}, [orgId, resetQueue]);

	const refreshVault = useCallback(() => {
		setDocsTick((t) => t + 1);
		void getDepartments()
			.then(setDepartments)
			.catch(() => undefined);
	}, []);

	const handleCreateDepartment = async (payload: CreateDepartmentPayload) => {
		const created = await createDepartment(payload);
		setDepartments((prev) => [...prev, created]);
		if (!uploadDepartmentId) {
			setUploadDepartmentId(created.id);
		}
	};

	const handleDepartmentChange = async (
		doc: OrgDocument,
		nextDepartmentId: string,
	) => {
		const normalized = nextDepartmentId || null;
		setUpdatingId(doc.id);
		setActionError(null);
		try {
			const updated = await updateVaultDocument(doc.id, {
				department_id: normalized,
				clear_department: normalized === null,
			});
			setDocuments((prev) =>
				prev.map((d) =>
					d.id === doc.id
						? {
								...d,
								...updated,
								department_id: normalized,
								department_name:
									departments.find((dept) => dept.id === normalized)?.name ??
									updated.department_name ??
									null,
							}
						: d,
				),
			);
			void getDepartments()
				.then(setDepartments)
				.catch(() => undefined);
		} catch (err) {
			setActionError(
				err instanceof Error ? err.message : 'Failed to update department.',
			);
		} finally {
			setUpdatingId(null);
		}
	};

	const handleVisibilityToggle = async (doc: OrgDocument) => {
		const nextVisibility: DocumentVisibility =
			doc.visibility === 'admins_only' ? 'all_members' : 'admins_only';
		setUpdatingId(doc.id);
		setActionError(null);
		try {
			const updated = await updateVaultDocument(doc.id, {
				visibility: nextVisibility,
			});
			setDocuments((prev) =>
				prev.map((d) =>
					d.id === doc.id
						? { ...d, ...updated, visibility: nextVisibility }
						: d,
				),
			);
		} catch (err) {
			setActionError(
				err instanceof Error ? err.message : 'Failed to update visibility.',
			);
		} finally {
			setUpdatingId(null);
		}
	};

	const handleDeleteDocument = async (doc: OrgDocument) => {
		setDeletingId(doc.id);
		setActionError(null);
		try {
			await deleteVaultDocument(doc.id);
			setDocuments((prev) => prev.filter((d) => d.id !== doc.id));
			setTotalDocuments((prev) => Math.max(0, prev - 1));
			void getDepartments()
				.then(setDepartments)
				.catch(() => undefined);
		} catch (err) {
			setActionError(
				err instanceof Error ? err.message : 'Failed to delete document.',
			);
		} finally {
			setDeletingId(null);
		}
	};

	const handleSeedDemo = async () => {
		setIsSeedingDemo(true);
		setActionError(null);
		try {
			await seedDemoVault();
			setMetaTick((t) => t + 1);
			setDocsTick((t) => t + 1);
		} catch (err) {
			setActionError(
				err instanceof Error
					? err.message
					: 'Unable to load sample company vault.',
			);
		} finally {
			setIsSeedingDemo(false);
		}
	};

	const handleAskInChat = async (doc: OrgDocument) => {
		setIsStartingChatId(doc.id);
		setActionError(null);
		try {
			const conversation = await createConversation({
				title: doc.file_name,
				is_draft: false,
			});
			useChatThreadStore.getState().setContextScope(conversation.id, {
				departmentIds: [],
				documentIds: [doc.id],
				strictGrounding: false,
			});
			const effectiveModel = await resolveOrgChatModel(orgId, defaultModel);
			bumpConversationsDirty();
			setPendingPrompt(`Summarize the key points from "${doc.file_name}"`);
			router.push(
				`/chat/${conversation.id}?model=${encodeURIComponent(effectiveModel)}`,
			);
		} catch (err) {
			setActionError(
				err instanceof Error ? err.message : 'Failed to start chat.',
			);
			setIsStartingChatId(null);
		}
	};

	const hasActiveFilters = Boolean(
		debouncedQuery || selectedDepartmentId || statusFilter !== 'all',
	);

	return {
		orgId,
		capabilities,
		isLoadingCapabilities,
		departments,
		selectedDepartmentId,
		setSelectedDepartmentId,
		uploadDepartmentId,
		setUploadDepartmentId,
		documents,
		totalDocuments,
		isLoadingDocs,
		loadError,
		searchQuery,
		setSearchQuery,
		debouncedQuery,
		statusFilter,
		setStatusFilter,
		isSeedingDemo,
		actionError,
		setActionError,
		isStartingChatId,
		deletingId,
		updatingId,
		hasActiveFilters,
		refreshVault,
		handleCreateDepartment,
		handleDepartmentChange,
		handleVisibilityToggle,
		handleDeleteDocument,
		handleSeedDemo,
		handleAskInChat,
	};
}
