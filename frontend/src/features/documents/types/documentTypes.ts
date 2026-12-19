export type ParserStrategy = 'speed' | 'quality';

export type DocumentScopeType = 'vault' | 'thread';

export type DocumentVisibility = 'all_members' | 'admins_only';

export type UploadStatus = 'uploading' | 'uploaded' | 'error';

export type BulkQueueItemStatus =
	| 'queued'
	| 'uploading'
	| 'uploaded'
	| 'duplicate'
	| 'error';

export interface UploadingFile {
	id: string;
	file: File;
	progress: number;
	status: UploadStatus;
	fileId: string;
	fileName: string;
	scopeKey?: string;
	error?: string;
	errorCode?: string;
	vectorIndex?: string;
	documentIds?: string[];
	conversationId?: string;
	fileUrl?: string;
	duplicate?: boolean;
	departmentId?: string | null;
	visibility?: DocumentVisibility;
	scopeType?: DocumentScopeType;
}

export interface BulkUploadQueueItem {
	id: string;
	file: File;
	fileName: string;
	fileSize: number;
	progress: number;
	status: BulkQueueItemStatus;
	error?: string;
	errorCode?: string;
	duplicate?: boolean;
	departmentId?: string | null;
	visibility: DocumentVisibility;
	parserStrategy: ParserStrategy;
	scopeType: DocumentScopeType;
	conversationId?: string | null;
}

export interface Department {
	id: string;
	name: string;
	slug?: string;
	description?: string | null;
	visibility?: DocumentVisibility;
	document_count?: number;
	created_at?: string;
}

export interface CreateDepartmentPayload {
	name: string;
	description?: string | null;
	visibility?: DocumentVisibility;
}

export interface OrgDocument {
	id: string;
	file_name: string;
	file_size?: number | null;
	mime_type?: string | null;
	file_extension?: string | null;
	scope_type: DocumentScopeType;
	conversation_id?: string | null;
	department_id?: string | null;
	department_name?: string | null;
	visibility: DocumentVisibility;
	status: string;
	parser_strategy?: ParserStrategy | null;
	page_count?: number | null;
	chunk_count?: number | null;
	num_chunks?: number | null;
	vector_index?: string | null;
	document_ids?: string[] | null;
	sha256?: string | null;
	duplicate?: boolean;
	created_at?: string;
	updated_at?: string;
}

export interface GetVaultDocumentsParams {
	q?: string;
	department_id?: string;
	scope_type?: DocumentScopeType;
	status?: string;
}

export interface VaultDocumentsResponse {
	documents: OrgDocument[];
	total: number;
}

export interface PatchDocumentPayload {
	department_id?: string | null;
	clear_department?: boolean;
	visibility?: DocumentVisibility;
}

export interface RagCapabilities {
	max_upload_bytes: number;
	supported_extensions: string[];
	quality_engine: string;
	speed_engine: string;
	ocr_available: boolean;
}

export interface DemoSeedResponse {
	seeded_count: number;
	documents: OrgDocument[];
}

export interface RagUploadPayload {
	file: File;
	conversation_id?: string | null;
	scope_type?: DocumentScopeType;
	department_id?: string | null;
	visibility?: DocumentVisibility;
	chunk_size?: number;
	chunk_overlap?: number;
	parser_strategy?: ParserStrategy;
}

export interface UploadRagDocumentWithProgressPayload extends RagUploadPayload {
	onProgress?: (progress: number) => void;
}

export interface RagUploadResponse {
	vector_index: string;
	document_ids: string[];
	num_chunks: number;
	conversation_id?: string | null;
	message?: string;
	file_id: string;
	file_name: string;
	duplicate?: boolean;
	document?: OrgDocument;
	id?: string;
	scope_type?: DocumentScopeType;
	department_id?: string | null;
	department_name?: string | null;
	visibility?: DocumentVisibility;
	page_count?: number | null;
	chunk_count?: number | null;
}

export interface RagDeletePayload {
	vector_index: string;
	document_ids: string[];
}

export interface RagDeleteResponse {
	vector_index: string;
	deleted_ids: string[];
	message: string;
}

export interface AttachedFile {
	file_id: string;
	file_name: string;
	document_ids?: string[];
}
