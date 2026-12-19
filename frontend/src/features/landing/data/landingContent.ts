export interface ArchStone {
	id: string;
	span: 'left' | 'right' | 'apex';
	indexLabel: string;
	shortLabel: string;
	title: string;
	marginalia: string;
}

export type DeploymentPostureId = 'sandbox' | 'byok' | 'private';
export type ParserModeId = 'quality' | 'speed';

export interface DeploymentPosture {
	id: DeploymentPostureId;
	label: string;
	subtitle: string;
	gatewayLabel: string;
	credentialStep: string;
	endpointNote: string;
}

export interface ExecutionScenario {
	id: string;
	label: string;
	prompt: string;
	documentName: string;
	retrievedSummary: string;
	chunks: Array<{
		ref: string;
		excerpt: string;
	}>;
	reasoningSteps: string[];
	outputHeadline: string;
	outputBullets: string[];
}

export interface StructuralChapter {
	id: string;
	index: string;
	title: string;
	summary: string;
	invariant: string;
}

export const ARCH_STONES: ArchStone[] = [
	{
		id: 'left-1',
		span: 'left',
		indexLabel: 'L01',
		shortLabel: 'OpenAI BYOK',
		title: 'OpenAI · Org-Approved Models',
		marginalia: 'Org-selected OpenAI models routed behind encrypted keys.',
	},
	{
		id: 'left-2',
		span: 'left',
		indexLabel: 'L02',
		shortLabel: 'Anthropic Claude',
		title: 'Anthropic Claude · Org-Selected',
		marginalia: 'Long-context Claude reasoning with visible thinking traces.',
	},
	{
		id: 'left-3',
		span: 'left',
		indexLabel: 'L03',
		shortLabel: 'xAI Grok',
		title: 'xAI Grok Models',
		marginalia: 'High-velocity Grok lane under unified tenant governance.',
	},
	{
		id: 'left-4',
		span: 'left',
		indexLabel: 'L04',
		shortLabel: 'Private MLX',
		title: 'Private MLX & vLLM',
		marginalia: 'Self-hosted MLX and vLLM with endpoint boundary checks.',
	},
	{
		id: 'apex',
		span: 'apex',
		indexLabel: 'APEX',
		shortLabel: 'KEYSTONE',
		title: 'Keystone Core',
		marginalia: 'Locks routing, org RAG, and key custody together.',
	},
	{
		id: 'right-1',
		span: 'right',
		indexLabel: 'R01',
		shortLabel: 'PGVector RAG',
		title: 'PGVector Org Retrieval',
		marginalia: 'Vector collections partitioned strictly per org and thread.',
	},
	{
		id: 'right-2',
		span: 'right',
		indexLabel: 'R02',
		shortLabel: 'Quality / Speed',
		title: 'Quality & Speed PDF Parsing',
		marginalia: 'Choose deep layout parsing or rapid chunk ingestion.',
	},
	{
		id: 'right-3',
		span: 'right',
		indexLabel: 'R03',
		shortLabel: 'Encrypted BYOK',
		title: 'AES / Fernet Encrypted BYOK',
		marginalia: 'Provider keys encrypted at rest, decrypted only in-memory.',
	},
	{
		id: 'right-4',
		span: 'right',
		indexLabel: 'R04',
		shortLabel: 'Tenant BFF',
		title: 'Clerk & BFF Tenant Boundary',
		marginalia: 'Server BFF binds verified org identity on every request.',
	},
];

export const TICKER_ITEMS = [
	'OPENAI ORG BYOK',
	'ANTHROPIC CLAUDE',
	'XAI GROK',
	'CUSTOM / OPENAI-COMPATIBLE ENDPOINTS',
	'PRIVATE MAC STUDIO MLX & VLLM',
	'PGVECTOR ORG-SCOPED RAG',
	'QUALITY & SPEED PDF PARSING',
	'AES / FERNET ENCRYPTED BYOK',
	'CLERK TENANT ISOLATION',
	'TRANSPARENT REASONING TOKENS',
];

export const COLLAPSE_FAILURES = [
	{
		id: 'shadow',
		label: 'Shadow Browser Tabs',
		note: 'Unlogged prompts in personal accounts',
	},
	{
		id: 'unscoped',
		label: 'Unscoped Vector Context',
		note: 'Chunks pooled without org boundaries',
	},
	{
		id: 'keys',
		label: 'Exposed Static Keys',
		note: 'Unrotated tokens in plain config',
	},
	{
		id: 'opaque',
		label: 'Opaque Model Output',
		note: 'Claims detached from source chunks',
	},
];

export const DEPLOYMENT_POSTURES: DeploymentPosture[] = [
	{
		id: 'sandbox',
		label: 'Managed Sandbox',
		subtitle: 'Asynx-hosted evaluation quota',
		gatewayLabel: 'Managed Sandbox Gateway',
		credentialStep: 'RPM & daily quota verified',
		endpointNote: 'Evaluation Baseline Model',
	},
	{
		id: 'byok',
		label: 'Cloud BYOK',
		subtitle: 'Fernet-encrypted organization keys',
		gatewayLabel: 'Org Cloud Provider Route',
		credentialStep: 'In-memory key decryption',
		endpointNote: 'OpenAI · Anthropic · xAI',
	},
	{
		id: 'private',
		label: 'Private Self-Hosted',
		subtitle: 'Local MLX or vLLM cluster',
		gatewayLabel: 'Private Cluster · Zero Egress',
		credentialStep: 'SSRF & endpoint check passed',
		endpointNote: 'MLX / vLLM + Private Embeddings',
	},
];

export const EXECUTION_SCENARIOS: ExecutionScenario[] = [
	{
		id: 'brief',
		label: 'Executive Brief',
		prompt: 'Synthesize Q3 infrastructure risks and capex from board PDFs.',
		documentName: 'Q3_Board_Infrastructure_Packet.pdf',
		retrievedSummary: 'Scoped to org_asynx_eval namespace',
		chunks: [
			{
				ref: 'Chunk 14 · Sec 4.2',
				excerpt: 'GPU capacity shifts to dedicated regional clusters before Q4.',
			},
			{
				ref: 'Chunk 19 · Sec 5.1',
				excerpt: 'Single-tenant retrieval isolation mandatory for European deployments.',
			},
		],
		reasoningSteps: [
			'Scoped retrieval to org_asynx_eval namespace',
			'Matched Q3 capex footnotes to risk register',
		],
		outputHeadline: 'Executive Summary · Infrastructure',
		outputBullets: [
			'Q3 risk centers on cross-region GPU capacity before Q4 [Sec 4.2].',
			'Per-org PGVector partitioning removes pooled-index audit blockers [Sec 5.1].',
		],
	},
	{
		id: 'contract',
		label: 'Contract Risk Scan',
		prompt: 'Flag auto-renewal traps and residency gaps in Vendor_MSA_2026.pdf.',
		documentName: 'Vendor_MSA_2026.pdf',
		retrievedSummary: 'Clause-aligned retrieval across exhibits',
		chunks: [
			{
				ref: 'Chunk 07 · Sec 9.4',
				excerpt: 'Auto-renews for 24-month terms unless 90-day notice arrives.',
			},
			{
				ref: 'Chunk 11 · Exhibit B',
				excerpt: 'Vendor may mirror telemetry outside EEA during failover.',
			},
		],
		reasoningSteps: [
			'Scanned renewal schedules and data exhibits',
			'Flagged 90-day lock-in and EEA failover clause',
		],
		outputHeadline: 'Contract Review · Priority Escalations',
		outputBullets: [
			'Auto-renewal trap: 24-month lock-in requires 90-day written notice [Sec 9.4].',
			'Residency gap: failover telemetry mirrors outside EEA boundaries [Exhibit B].',
		],
	},
	{
		id: 'audit',
		label: 'Architecture Audit',
		prompt: 'Audit multi-tenant API boundaries for cross-org leakage vectors.',
		documentName: 'Platform_Security_Spec_v4.pdf',
		retrievedSummary: 'Schema invariants isolated to org',
		chunks: [
			{
				ref: 'Chunk 03 · Sec 2.1',
				excerpt: 'Next.js BFF signs org_id headers via X-Internal-API-Key.',
			},
			{
				ref: 'Chunk 08 · Sec 3.3',
				excerpt: 'Vector collections enforce exact org_{org_id}_ prefix match.',
			},
		],
		reasoningSteps: [
			'Traced trust boundary from BFF to FastAPI',
			'Verified org_id prefix guard on retrieval',
		],
		outputHeadline: 'Architecture Findings · Boundary Check',
		outputBullets: [
			'Client payloads cannot spoof org_id or internal keys [Sec 2.1].',
			'Collection-prefix checks block cross-tenant index attachment [Sec 3.3].',
		],
	},
];

export const STRUCTURAL_CHAPTERS: StructuralChapter[] = [
	{
		id: 'routing',
		index: '01',
		title: 'Unified Model Routing',
		summary:
			'Route OpenAI, Anthropic, xAI, or self-hosted MLX endpoints through one consistent streaming interface.',
		invariant: 'Zero Vendor Lock-In',
	},
	{
		id: 'isolation',
		index: '02',
		title: 'Hard Tenant Bulkheads',
		summary:
			'Clerk verifies org membership while PGVector partitions every embedding strictly per organization.',
		invariant: 'Per-Org Vector Isolation',
	},
	{
		id: 'documents',
		index: '03',
		title: 'Dual-Mode Parsing',
		summary:
			'Switch between deep layout extraction for contracts and rapid ingestion for internal briefs.',
		invariant: 'Quality Or Speed',
	},
	{
		id: 'reasoning',
		index: '04',
		title: 'Live Reasoning Trace',
		summary:
			'Inspect native model thinking tokens alongside grounded answers and verifiable source citations.',
		invariant: 'Transparent Thinking Stream',
	},
];
