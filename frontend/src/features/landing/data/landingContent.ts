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
	outputParagraphs: string[];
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
		marginalia:
			'Stone 01 · Left Span — Frontier synthesis and rapid structured tool calls routed behind organization-selected Model IDs and encrypted keys.',
	},
	{
		id: 'left-2',
		span: 'left',
		indexLabel: 'L02',
		shortLabel: 'Anthropic Claude',
		title: 'Anthropic Claude · Org-Selected',
		marginalia:
			'Stone 02 · Left Span — Long-context technical reasoning with optional custom gateway base URL and native thinking trace visibility.',
	},
	{
		id: 'left-3',
		span: 'left',
		indexLabel: 'L03',
		shortLabel: 'xAI Grok',
		title: 'xAI Grok Models',
		marginalia:
			'Stone 03 · Left Span — High-velocity analytical model lane managed uniformly alongside peer cloud providers.',
	},
	{
		id: 'left-4',
		span: 'left',
		indexLabel: 'L04',
		shortLabel: 'Private MLX',
		title: 'Private MLX & vLLM',
		marginalia:
			'Stone 04 · Left Span — Sovereign inference against self-hosted Apple Silicon MLX or vLLM clusters with configurable network boundary checks.',
	},
	{
		id: 'apex',
		span: 'apex',
		indexLabel: 'APEX',
		shortLabel: 'KEYSTONE',
		title: 'Keystone Equilibrium Layer',
		marginalia:
			'Crown Wedge · Apex — Locks model routing, org-scoped PGVector retrieval, and encrypted BYOK custody into a single load-bearing workspace.',
	},
	{
		id: 'right-1',
		span: 'right',
		indexLabel: 'R01',
		shortLabel: 'PGVector RAG',
		title: 'PGVector Org Retrieval',
		marginalia:
			'Stone 01 · Right Span — Vector collections partitioned by org_{org_id}_conv_{id} so semantic retrieval never crosses tenant lines.',
	},
	{
		id: 'right-2',
		span: 'right',
		indexLabel: 'R02',
		shortLabel: 'Quality / Speed',
		title: 'Quality & Speed PDF Parsing',
		marginalia:
			'Stone 02 · Right Span — Choose deep layout and table fidelity for contracts, or rapid chunk ingestion for internal briefs.',
	},
	{
		id: 'right-3',
		span: 'right',
		indexLabel: 'R03',
		shortLabel: 'Encrypted BYOK',
		title: 'AES / Fernet Encrypted BYOK',
		marginalia:
			'Stone 03 · Right Span — Organization admins supply, verify, and rotate provider keys stored encrypted at rest and decrypted only in-memory.',
	},
	{
		id: 'right-4',
		span: 'right',
		indexLabel: 'R04',
		shortLabel: 'Tenant BFF',
		title: 'Clerk & BFF Tenant Boundary',
		marginalia:
			'Stone 04 · Right Span — Every request binds org_id and role at the server BFF boundary via X-Tenant-Org-Id before reaching FastAPI.',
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
		note: 'Unlogged prompts scattered across personal accounts',
	},
	{
		id: 'unscoped',
		label: 'Unscoped Vector Context',
		note: 'Document chunks pooled without organization bulkheads',
	},
	{
		id: 'keys',
		label: 'Exposed Static Keys',
		note: 'Shared API tokens sitting unrotated in plain config',
	},
	{
		id: 'opaque',
		label: 'Opaque Model Output',
		note: 'Answers detached from source chunks and reasoning',
	},
];

export const DEPLOYMENT_POSTURES: DeploymentPosture[] = [
	{
		id: 'sandbox',
		label: 'Managed Sandbox',
		subtitle: 'Asynx-provisioned evaluation baseline with RPM & daily caps',
		gatewayLabel: 'Routed -> Managed Evaluation Gateway',
		credentialStep: 'Sandbox Quota Checked -> Daily Chat & RPM Guard Active',
		endpointNote: 'GPT-5 Mini · Managed Evaluation Baseline',
	},
	{
		id: 'byok',
		label: 'Cloud BYOK',
		subtitle: 'Organization-owned keys encrypted via Fernet at rest',
		gatewayLabel: 'Routed -> Org Cloud Provider Key',
		credentialStep:
			'OrganizationAIConfig Decrypted In-Memory (Zero Plaintext Logs)',
		endpointNote: 'Org-Scoped OpenAI / Anthropic / xAI',
	},
	{
		id: 'private',
		label: 'Private Self-Hosted',
		subtitle: 'Self-hosted Apple Silicon MLX or internal vLLM cluster',
		gatewayLabel: 'Routed -> Private Inference Endpoint (Zero Cloud Egress)',
		credentialStep:
			'SSRF & Endpoint Verified -> Private LLM + Private Embedding Active',
		endpointNote: 'Qwen2.5-7B-Instruct-4bit · Qwen3-Embedding (MLX)',
	},
];

export const EXECUTION_SCENARIOS: ExecutionScenario[] = [
	{
		id: 'brief',
		label: 'Executive Brief Synthesis',
		prompt:
			'Synthesize Q3 infrastructure risks and capex commitments from the attached Board & Ops PDFs into a one-page executive brief.',
		documentName: 'Q3_Board_Infrastructure_Packet.pdf',
		retrievedSummary: 'Top-k chunks scoped to org_asynx_eval namespace',
		chunks: [
			{
				ref: 'Chunk 14 · Sec 4.2',
				excerpt:
					'GPU inference capacity commitments shift toward dedicated regional clusters ahead of Q4 enterprise onboarding.',
			},
			{
				ref: 'Chunk 19 · Sec 5.1',
				excerpt:
					'Single-tenant retrieval isolation remains mandatory across regulated European client deployments.',
			},
		],
		reasoningSteps: [
			'Verifying tenant namespace org_asynx_eval before indexing vector candidates…',
			'Cross-checking capex footnotes in Section 4.2 against Q3 infrastructure risk register…',
			'Structuring concise board summary with verifiable section provenance…',
		],
		outputHeadline: 'Executive Summary · Infrastructure & Commitments',
		outputParagraphs: [
			'Primary Q3 exposure concentrates around cross-region inference capacity ahead of Q4 onboarding [Chunk 14 · Sec 4.2].',
			'Storage-layer isolation via per-organization PGVector partitioning eliminates pooled-index audit blockers for European clients [Chunk 19 · Sec 5.1].',
		],
	},
	{
		id: 'contract',
		label: 'Contract & PDF Risk Extraction',
		prompt:
			'Extract non-standard indemnity clauses, auto-renewal traps, and data-residency gaps from Vendor_MSA_2026.pdf.',
		documentName: 'Vendor_MSA_2026.pdf',
		retrievedSummary: 'Clause-aligned retrieval across tables and exhibits',
		chunks: [
			{
				ref: 'Chunk 07 · Sec 9.4',
				excerpt:
					'Agreement renews automatically for successive 24-month terms unless written notice arrives 90 days prior.',
			},
			{
				ref: 'Chunk 11 · Exhibit B',
				excerpt:
					'Vendor retains discretion to mirror operational telemetry outside EEA boundaries during failover events.',
			},
		],
		reasoningSteps: [
			'Inspecting Exhibits & Renewal schedules extracted from Vendor_MSA_2026.pdf…',
			'Flagging 90-day notice window and unilateral EEA failover mirroring language…',
			'Formatting redline checklist grounded directly to source exhibits…',
		],
		outputHeadline: 'Contract Review · Two Priority Escalations',
		outputParagraphs: [
			'1. Auto-Renewal Trap: 24-month lock-in requires written non-renewal notice at least 90 days before expiration [Chunk 07 · Sec 9.4].',
			'2. Data Residency Gap: Failover telemetry mirroring outside the EEA conflicts with standard EU residency commitments [Chunk 11 · Exhibit B].',
		],
	},
	{
		id: 'audit',
		label: 'Technical Architecture Audit',
		prompt:
			'Review our multi-tenant API boundary against cross-organization leakage vectors and identify trust boundaries.',
		documentName: 'Platform_Security_Spec_v4.pdf',
		retrievedSummary: 'Architecture & schema invariants isolated to org',
		chunks: [
			{
				ref: 'Chunk 03 · Sec 2.1',
				excerpt:
					'Client payloads never supply authoritative org_id; Next.js BFF signs headers via X-Internal-API-Key.',
			},
			{
				ref: 'Chunk 08 · Sec 3.3',
				excerpt:
					'Vector collection prefixes require exact org_{org_id}_ ownership match on retrieval and deletion.',
			},
		],
		reasoningSteps: [
			'Mapping trust boundary transitions between browser client, Next.js BFF, and FastAPI…',
			'Confirming conversation updates cannot reassign foreign vector_index values…',
			'Compiling verification ledger referencing spec sections 2.1 and 3.3…',
		],
		outputHeadline: 'Architecture Findings · Boundary Verification',
		outputParagraphs: [
			'Identity provenance is properly anchored server-side: client requests cannot spoof org_id or internal keys [Chunk 03 · Sec 2.1].',
			'Collection-prefix enforcement on both chat retrieval and RAG deletion prevents cross-tenant index attachment [Chunk 08 · Sec 3.3].',
		],
	},
];

export const STRUCTURAL_CHAPTERS: StructuralChapter[] = [
	{
		id: 'routing',
		index: '01',
		title: 'Multi-Provider Routing Without Drift',
		summary:
			'Route tasks across your organization-approved OpenAI, Anthropic Claude, xAI Grok, or OpenAI-compatible MLX and vLLM endpoints from one consistent interface. Swap models as capabilities evolve without rewriting your knowledge layer.',
		invariant: 'Unified SSE & Credentials Pipeline · Zero Vendor Lock-In',
	},
	{
		id: 'isolation',
		index: '02',
		title: 'Tenant Isolation at the Storage Boundary',
		summary:
			'Organization membership is verified through Clerk and enforced at the Backend-for-Frontend boundary via X-Tenant-Org-Id. Every PGVector embedding and conversation thread is strictly partitioned per organization—never pooled across tenants.',
		invariant: 'BFF Header Signing · org_{org_id}_ Collection Bulkheads',
	},
	{
		id: 'documents',
		index: '03',
		title: 'Dual-Mode Document Intelligence',
		summary:
			'Real enterprise documents vary wildly. Choose Quality mode for dense contracts, tables, and multi-column PDFs, or Speed mode for rapid ingestion of high-volume briefs—each cleanly chunked and scoped to your active organization.',
		invariant: 'Quality Layout Parser + Speed Ingestion · Scoped PGVector',
	},
	{
		id: 'reasoning',
		index: '04',
		title: 'Transparent Reasoning, Zero Black-Box Theater',
		summary:
			'When models deliberate on complex audits or synthesis, Keystone surfaces native reasoning token streams alongside structured final outputs—so domain experts can inspect how an answer was reached before acting on it.',
		invariant: 'Collapsible Live Thinking Stream · Verifiable Citations',
	},
];
