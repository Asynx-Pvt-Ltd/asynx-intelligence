import { z } from 'zod';

export const chatRequestSchema = z.object({
	messages: z
		.array(
			z.object({
				role: z.enum(['system', 'user', 'assistant']),
				content: z.string().min(1),
			}),
		)
		.min(1),
	model_name: z.string().default('gpt-5-mini'),
	conversation_id: z.string().uuid().optional().nullable(),
	k: z.number().int().min(0).max(50).default(10),
	kwargs: z.record(z.string(), z.unknown()).default({}),
	department_ids: z.array(z.string().uuid()).optional(),
	document_ids: z.array(z.string().uuid()).optional(),
	strict_grounding: z.boolean().default(false),
});
