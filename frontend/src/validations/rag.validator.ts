import { z } from 'zod';
import {
	getFileExtension,
	isSupportedDocumentExtension,
	MAX_PDF_BYTES,
	SUPPORTED_DOCUMENT_LABEL,
} from '@/src/features/documents/lib/documentUtils';

const ALLOWED_MIME_TYPES = new Set([
	'',
	'application/octet-stream',
	'application/pdf',
	'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
	'text/plain',
	'text/markdown',
	'text/x-markdown',
	'text/csv',
	'application/csv',
	'application/vnd.ms-excel',
	'application/json',
	'text/json',
	'application/x-yaml',
	'text/yaml',
]);

export const ragUploadSchema = z
	.object({
		file: z
			.instanceof(File, { message: 'A document file is required.' })
			.refine((file) => file.size > 0, {
				message: 'Uploaded file is empty.',
			})
			.refine(
				(file) => getFileExtension(file.name) !== '.doc',
				{
					message:
						'Legacy .doc files are not supported. Please convert to .docx or .pdf.',
				},
			)
			.refine((file) => isSupportedDocumentExtension(file.name), {
				message: `Unsupported file type. Supported formats: ${SUPPORTED_DOCUMENT_LABEL}.`,
			})
			.refine(
				(file) =>
					ALLOWED_MIME_TYPES.has(file.type) || file.type.startsWith('text/'),
				{
					message: 'Unsupported file MIME type.',
				},
			)
			.refine((file) => file.size <= MAX_PDF_BYTES, {
				message: 'File size must be 25MB or less.',
			}),

		org_id: z.string({ message: 'organization id is required' }).min(1),
		user_id: z.string({ message: 'user id is required' }).min(1),
		conversation_id: z
			.string({ message: 'conversation_id is required.' })
			.uuid({ message: 'conversation_id must be a valid UUID.' }),

		chunk_size: z.coerce
			.number({
				message: 'chunk_size must be a number.',
			})
			.int('chunk_size must be an integer.')
			.min(100, 'chunk_size must be at least 100.')
			.max(5000, 'chunk_size must be at most 5000.'),

		chunk_overlap: z.coerce
			.number({
				message: 'chunk_overlap must be a number.',
			})
			.int('chunk_overlap must be an integer.')
			.min(0, 'chunk_overlap cannot be negative.')
			.max(2000, 'chunk_overlap is too large.'),

		parser_strategy: z.enum(['quality', 'speed'], {
			message: 'parser_strategy must be either quality or speed.',
		}),
	})
	.refine((data) => data.chunk_overlap < data.chunk_size, {
		message: 'chunk_overlap must be smaller than chunk_size.',
		path: ['chunk_overlap'],
	});

export const ragDeleteSchema = z.object({
	vector_index: z
		.string({ message: 'vector_index is required.' })
		.trim()
		.min(1, 'vector_index is required.')
		.max(300, 'vector_index is too long.')
		.regex(/^[a-zA-Z0-9_-]+$/, {
			message:
				'vector_index can only contain letters, numbers, underscores, and hyphens.',
		}),

	document_ids: z
		.array(
			z
				.string({ message: 'Each document id must be a string.' })
				.trim()
				.min(1, 'Document id cannot be empty.'),
		)
		.min(1, 'At least one document id is required.'),
});
