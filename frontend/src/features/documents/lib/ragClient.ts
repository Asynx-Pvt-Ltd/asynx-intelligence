import { API_ENDPOINTS } from '@/src/constants/api.constants';
import { toApiError } from '@/src/lib/apiError';
import type {
	CreateDepartmentPayload,
	DemoSeedResponse,
	Department,
	GetVaultDocumentsParams,
	OrgDocument,
	PatchDocumentPayload,
	RagCapabilities,
	RagDeletePayload,
	RagDeleteResponse,
	RagUploadPayload,
	RagUploadResponse,
	UploadRagDocumentWithProgressPayload,
	VaultDocumentsResponse,
} from '../types/documentTypes';

const NEXT_URL = API_ENDPOINTS.NEXT_URL;

function parsePayloadText(rawText: string): unknown {
	const trimmed = rawText.trim();
	if (!trimmed) return null;
	try {
		return JSON.parse(trimmed) as unknown;
	} catch {
		return trimmed;
	}
}

async function parseErrorResponse(res: Response, fallback: string): Promise<Error> {
	const rawText = await res.text().catch(() => '');
	const payload = parsePayloadText(rawText);
	return toApiError(
		res.status,
		payload,
		fallback,
		res.headers.get('retry-after'),
	);
}

function buildUploadFormData({
	file,
	conversation_id,
	scope_type = 'thread',
	department_id,
	visibility = 'all_members',
	chunk_size = 1000,
	chunk_overlap = 200,
	parser_strategy = 'speed',
}: RagUploadPayload): FormData {
	const formData = new FormData();
	formData.append('file', file);
	formData.append('chunk_size', String(chunk_size));
	formData.append('chunk_overlap', String(chunk_overlap));
	formData.append('parser_strategy', parser_strategy);
	formData.append('scope_type', scope_type);
	formData.append('visibility', visibility);
	if (conversation_id) {
		formData.append('conversation_id', conversation_id);
	}
	if (department_id) {
		formData.append('department_id', department_id);
	}
	return formData;
}

/** Uploads a document to the RAG indexing endpoint using Fetch. */
export async function uploadRagDocument(
	payload: RagUploadPayload,
): Promise<RagUploadResponse> {
	const formData = buildUploadFormData(payload);

	const url = `${NEXT_URL}${API_ENDPOINTS.RAG.UPLOAD}`;
	const res = await fetch(url, {
		method: 'POST',
		body: formData,
	});

	if (!res.ok) {
		throw await parseErrorResponse(res, 'Failed to upload document');
	}

	return (await res.json()) as RagUploadResponse;
}

/** Uploads a document to the RAG indexing endpoint with XHR upload progress callbacks. */
export function uploadRagDocumentWithProgress({
	onProgress,
	...payload
}: UploadRagDocumentWithProgressPayload): Promise<RagUploadResponse> {
	return new Promise((resolve, reject) => {
		const formData = buildUploadFormData(payload);

		const url = `${NEXT_URL}${API_ENDPOINTS.RAG.UPLOAD}`;
		const xhr = new XMLHttpRequest();

		xhr.open('POST', url, true);

		xhr.upload.addEventListener('progress', (event) => {
			if (!event.lengthComputable) return;

			const progress = Math.round((event.loaded / event.total) * 100);
			onProgress?.(progress);
		});

		xhr.onload = () => {
			const isOk = xhr.status >= 200 && xhr.status < 300;
			const parsed = parsePayloadText(xhr.responseText);

			if (!isOk) {
				reject(
					toApiError(
						xhr.status,
						parsed,
						'Failed to upload document',
						xhr.getResponseHeader('retry-after'),
					),
				);
				return;
			}

			if (parsed === null || typeof parsed === 'string') {
				reject(new Error('Invalid upload response'));
				return;
			}

			resolve(parsed as RagUploadResponse);
		};

		xhr.onerror = () => {
			reject(new Error('Network error while uploading document'));
		};

		xhr.onabort = () => {
			reject(new Error('Upload aborted'));
		};

		xhr.send(formData);
	});
}

/** Deletes indexed document chunks from the tenant's PGVector store. */
export async function deleteRagDocuments(
	payload: RagDeletePayload,
): Promise<RagDeleteResponse> {
	const url = `${NEXT_URL}${API_ENDPOINTS.RAG.DELETE}`;

	const res = await fetch(url, {
		method: 'DELETE',
		headers: {
			'Content-Type': 'application/json',
		},
		body: JSON.stringify(payload),
	});

	if (!res.ok) {
		throw await parseErrorResponse(res, 'Failed to delete documents');
	}

	return (await res.json()) as RagDeleteResponse;
}

interface RawOrgDocument extends Partial<OrgDocument> {
	byte_size?: number | null;
	extension?: string | null;
	sha256_hash?: string | null;
}

interface RawCapabilitiesResponse {
	max_upload_bytes?: number;
	supported_extensions?: string[];
	sandbox_max_pages?: number;
	quality_engine?: string;
	speed_engine?: string;
	ocr_available?: boolean;
	llama_parse_ocr_enabled?: boolean;
	engines?: {
		speed?: { pdf?: string };
		quality?: { pymupdf?: boolean; pdfplumber?: boolean };
		office?: string[];
	};
}

function normalizeOrgDocument(raw: RawOrgDocument): OrgDocument {
	return {
		...raw,
		id: raw.id ?? '',
		file_name: raw.file_name ?? 'Untitled document',
		scope_type: raw.scope_type ?? 'vault',
		visibility: raw.visibility ?? 'all_members',
		status: raw.status ?? 'indexed',
		file_size: raw.file_size ?? raw.byte_size ?? null,
		file_extension: raw.file_extension ?? raw.extension ?? null,
		sha256: raw.sha256 ?? raw.sha256_hash ?? null,
		chunk_count: raw.chunk_count ?? raw.num_chunks ?? null,
	};
}

/** Fetches parser engines, max file size, supported extensions, and OCR availability. */
export async function getRagCapabilities(): Promise<RagCapabilities> {
	const res = await fetch(`${NEXT_URL}${API_ENDPOINTS.RAG.CAPABILITIES}`, {
		method: 'GET',
		cache: 'no-store',
	});

	if (!res.ok) {
		throw await parseErrorResponse(res, 'Failed to load parser capabilities');
	}

	const raw = (await res.json()) as RawCapabilitiesResponse;
	const speedEngine = raw.speed_engine ?? raw.engines?.speed?.pdf ?? 'pypdf';

	let qualityEngine = raw.quality_engine;
	if (!qualityEngine) {
		const qualityParts: string[] = [];
		if (raw.engines?.quality?.pymupdf) qualityParts.push('PyMuPDF');
		if (raw.engines?.quality?.pdfplumber) qualityParts.push('pdfplumber');
		qualityEngine =
			qualityParts.length > 0 ? qualityParts.join(' + ') : 'PyMuPDF + pdfplumber';
	}

	return {
		max_upload_bytes: raw.max_upload_bytes ?? 25 * 1024 * 1024,
		supported_extensions: Array.isArray(raw.supported_extensions)
			? raw.supported_extensions
			: [],
		speed_engine: speedEngine,
		quality_engine: qualityEngine,
		ocr_available: Boolean(raw.ocr_available ?? raw.llama_parse_ocr_enabled),
	};
}

/** Fetches organization knowledge vault departments. */
export async function getDepartments(): Promise<Department[]> {
	const res = await fetch(`${NEXT_URL}${API_ENDPOINTS.RAG.DEPARTMENTS}`, {
		method: 'GET',
		cache: 'no-store',
	});

	if (!res.ok) {
		throw await parseErrorResponse(res, 'Failed to load departments');
	}

	const data = (await res.json()) as
		| Department[]
		| { departments?: Department[] };
	if (Array.isArray(data)) return data;
	return Array.isArray(data?.departments) ? data.departments : [];
}

/** Creates a new knowledge vault department (admin only). */
export async function createDepartment(
	payload: CreateDepartmentPayload,
): Promise<Department> {
	const res = await fetch(`${NEXT_URL}${API_ENDPOINTS.RAG.DEPARTMENTS}`, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify(payload),
	});

	if (!res.ok) {
		throw await parseErrorResponse(res, 'Failed to create department');
	}

	const data = (await res.json()) as Department | { department?: Department };
	if ('department' in data && data.department) return data.department;
	return data as Department;
}

/** Fetches persisted vault and thread documents for the active organization. */
export async function getVaultDocuments(
	params: GetVaultDocumentsParams = {},
): Promise<VaultDocumentsResponse> {
	const search = new URLSearchParams();
	if (params.q?.trim()) search.set('q', params.q.trim());
	if (params.department_id) search.set('department_id', params.department_id);
	if (params.scope_type) search.set('scope_type', params.scope_type);
	if (params.status && params.status !== 'all') {
		search.set('status', params.status);
	}

	const qs = search.toString();
	const url = `${NEXT_URL}${API_ENDPOINTS.RAG.DOCUMENTS}${qs ? `?${qs}` : ''}`;

	const res = await fetch(url, {
		method: 'GET',
		cache: 'no-store',
	});

	if (!res.ok) {
		throw await parseErrorResponse(res, 'Failed to load vault documents');
	}

	const data = (await res.json()) as
		| RawOrgDocument[]
		| (Partial<VaultDocumentsResponse> & { items?: RawOrgDocument[] });
	if (Array.isArray(data)) {
		const normalized = data.map(normalizeOrgDocument);
		return { documents: normalized, total: normalized.length };
	}
	const rawDocs = Array.isArray(data?.items)
		? data.items
		: Array.isArray(data?.documents)
			? data.documents
			: [];
	const docs = rawDocs.map(normalizeOrgDocument);
	return {
		documents: docs,
		total: typeof data?.total === 'number' ? data.total : docs.length,
	};
}

/** Updates department categorization or visibility on a vault document. */
export async function updateVaultDocument(
	documentId: string,
	payload: PatchDocumentPayload,
): Promise<OrgDocument> {
	const url = `${NEXT_URL}${API_ENDPOINTS.RAG.DOCUMENTS}/${encodeURIComponent(documentId)}`;
	const res = await fetch(url, {
		method: 'PATCH',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify(payload),
	});

	if (!res.ok) {
		throw await parseErrorResponse(res, 'Failed to update document');
	}

	const data = (await res.json()) as
		| RawOrgDocument
		| { document?: RawOrgDocument };
	if ('document' in data && data.document) {
		return normalizeOrgDocument(data.document);
	}
	return normalizeOrgDocument(data as RawOrgDocument);
}

/** Permanently deletes a document and its indexed vectors from the vault. */
export async function deleteVaultDocument(documentId: string): Promise<void> {
	const url = `${NEXT_URL}${API_ENDPOINTS.RAG.DOCUMENTS}/${encodeURIComponent(documentId)}`;
	const res = await fetch(url, {
		method: 'DELETE',
	});

	if (!res.ok) {
		throw await parseErrorResponse(res, 'Failed to delete document');
	}
}

/** Seeds sample multi-department company documents into an empty org vault. */
export async function seedDemoVault(): Promise<DemoSeedResponse> {
	const res = await fetch(`${NEXT_URL}${API_ENDPOINTS.RAG.DEMO_SEED}`, {
		method: 'POST',
	});

	if (!res.ok) {
		throw await parseErrorResponse(res, 'Failed to seed sample company vault');
	}

	const data = (await res.json()) as {
		seeded_count?: number;
		documents?: RawOrgDocument[];
	};
	const docs = Array.isArray(data?.documents)
		? data.documents.map(normalizeOrgDocument)
		: [];
	return {
		seeded_count:
			typeof data?.seeded_count === 'number' ? data.seeded_count : docs.length,
		documents: docs,
	};
}
