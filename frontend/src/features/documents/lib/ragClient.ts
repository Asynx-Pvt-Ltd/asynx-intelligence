import { API_ENDPOINTS } from '@/src/constants/api.constants';
import { toApiError } from '@/src/lib/apiError';
import type {
	RagDeletePayload,
	RagDeleteResponse,
	RagUploadPayload,
	RagUploadResponse,
	UploadRagDocumentWithProgressPayload,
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

/** Uploads a PDF document to the RAG indexing endpoint using Fetch. */
export async function uploadRagDocument({
	file,
	conversation_id,
	chunk_size = 1000,
	chunk_overlap = 200,
	parser_strategy = 'speed',
}: RagUploadPayload): Promise<RagUploadResponse> {
	const formData = new FormData();
	formData.append('file', file);
	formData.append('chunk_size', String(chunk_size));
	formData.append('chunk_overlap', String(chunk_overlap));
	formData.append('parser_strategy', parser_strategy);
	if (conversation_id) {
		formData.append('conversation_id', conversation_id);
	}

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

/** Uploads a PDF document to the RAG indexing endpoint with XHR upload progress callbacks. */
export function uploadRagDocumentWithProgress({
	file,
	conversation_id,
	chunk_size = 1000,
	chunk_overlap = 200,
	parser_strategy = 'speed',
	onProgress,
}: UploadRagDocumentWithProgressPayload): Promise<RagUploadResponse> {
	return new Promise((resolve, reject) => {
		const formData = new FormData();
		formData.append('file', file);
		formData.append('chunk_size', String(chunk_size));
		formData.append('chunk_overlap', String(chunk_overlap));
		formData.append('parser_strategy', parser_strategy);
		if (conversation_id) {
			formData.append('conversation_id', conversation_id);
		}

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
			const payload = parsePayloadText(xhr.responseText);

			if (!isOk) {
				reject(
					toApiError(
						xhr.status,
						payload,
						'Failed to upload document',
						xhr.getResponseHeader('retry-after'),
					),
				);
				return;
			}

			if (payload === null || typeof payload === 'string') {
				reject(new Error('Invalid upload response'));
				return;
			}

			resolve(payload as RagUploadResponse);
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
