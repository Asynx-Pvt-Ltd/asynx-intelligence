import type { Dictionary } from './types';
import { enConversion } from './en.conversion';
export type { Dictionary, ShowcaseTabItem } from './types';

export const en: Dictionary = {
	locale: {
		label: 'English',
		switcherLabel: 'Language',
	},
	masthead: {
		brand: 'Keystone',
		byAsynx: '/ Asynx',
		nav: {
			meaning: 'Why It Works',
			showcase: 'How It Works',
			liveTrace: 'Use Cases',
			architecture: 'Security',
			contact: 'Contact',
		},
		actions: {
			signIn: 'Sign In',
			startEvaluating: 'Start Free 25-Chat Sandbox',
		},
		aria: {
			scrollTop: 'Scroll to top of Keystone',
			primaryNav: 'Primary landing sections',
		},
	},
	hero: {
		eyebrow: 'Department-isolated AI for 11–250 person non-tech teams',
		headline:
			'Page-cited answers across 12 company file formats, running on your OpenAI, Claude, or Grok keys or your own server.',
		subheadline:
			'Built for non-technical teams of 11–250. Group contracts, spreadsheets, and manuals by department, verify every answer with clickable page numbers and reasoning steps, and switch freely between your own OpenAI, Claude, or Grok keys and self-hosted servers. Backed directly by Asynx engineers.',
		primaryCta: 'Start Free 25-Chat Sandbox',
		ctaMicrocopy:
			'Includes 25 free chats and 3 uploads per day (up to 40 pages per PDF). No credit card required.',
		secondaryCta: 'Inspect live trace',
		contactCta: 'Book a Founder Walkthrough',
		invariantsLine:
			'Built by Asynx (5.0★ Clutch · 30+ custom client platforms operated) · 4-business-hour founder reply',
		complianceChips: [
			'12 File Formats',
			'Admin-Only Folders',
			'Your Keys or Private Server',
			'Clickable Page Citations',
		],
	},
	archInstrument: {
		leftSpanLabel: 'AI MODELS',
		rightSpanLabel: 'COMPANY SAFEGUARDS',
		apexLoadLabel: 'CONTROL CENTER',
		clickHint: 'Select any block to see how it protects your business',
		ariaLabel:
			'Diagram showing how Keystone connects AI models with company privacy safeguards',
		stones: {
			'left-1': {
				shortLabel: 'OpenAI',
				title: 'OpenAI Models',
				marginalia: 'Run approved OpenAI models under your company account.',
			},
			'left-2': {
				shortLabel: 'Claude',
				title: 'Anthropic Claude',
				marginalia:
					'Deep document analysis with clear step-by-step reasoning.',
			},
			'left-3': {
				shortLabel: 'Grok',
				title: 'xAI Grok',
				marginalia: 'Fast analytical answers managed in the same workspace.',
			},
			'left-4': {
				shortLabel: 'Private Server',
				title: 'Your Own Private Server',
				marginalia:
					'Connect multiple self-hosted chat and indexing servers with automatic model discovery.',
			},
			apex: {
				shortLabel: 'KEYSTONE',
				title: 'Keystone Control Layer',
				marginalia:
					'Keeps models, company files, and department permissions locked under one roof.',
			},
			'right-1': {
				shortLabel: 'Isolated Files',
				title: 'Company-Only Knowledge',
				marginalia:
					'Documents stay locked to your organization and never mix across clients.',
			},
			'right-2': {
				shortLabel: '12 File Formats',
				title: 'Tables & Scans',
				marginalia:
					'Reads dense contracts, spreadsheets, slides, and scanned PDFs accurately.',
			},
			'right-3': {
				shortLabel: 'Your API Keys',
				title: 'Encrypted Key Storage',
				marginalia: 'Your OpenAI, Claude, and Grok keys stay encrypted at rest.',
			},
			'right-4': {
				shortLabel: 'Team Access',
				title: 'Admin & Department Rules',
				marginalia:
					'Hide sensitive HR, legal, or board folders behind admins-only rules.',
			},
		},
	},
	showcase: {
		eyebrow: 'INSIDE KEYSTONE',
		headline: 'Built for real operations, not tech demos.',
		subheadline:
			'Try the interactive workspace below. Each view shows the clickable page citations, department filters, and key or server controls built into Keystone.',
		custodyStrip: '12 File Formats · Department Isolation · Page Citations',
		postureBar: [
			'Guided 25-Chat Sandbox',
			'Your Own AI Keys',
			'Private Self-Hosted Server',
		],
		tabs: [
			{
				id: 'chat',
				label: 'Executive Document Briefs',
				badge: 'Page Citations',
				caption:
					'Upload contracts, reports, or SOPs and get direct answers backed by exact pages.',
				imageSrc: '/images/showcase/keystone-chat-preview.jpg',
			},
			{
				id: 'models',
				label: 'Your Keys or Private Server',
				badge: 'Flexible Models',
				caption:
					'Switch between OpenAI, Claude, Grok, or self-hosted servers with automatic model discovery.',
				imageSrc: '/images/showcase/keystone-models-preview.jpg',
			},
			{
				id: 'settings',
				label: 'Team & Data Control',
				badge: 'Admin Controls',
				caption:
					'Manage admins-only folders, AI keys, and strict company boundaries.',
				imageSrc: '/images/showcase/keystone-settings-preview.jpg',
			},
		],
		contactPrompt: 'Evaluating Keystone or custom AI workflows for your team?',
		contactLink: 'Book a Founder Walkthrough',
	},
	meaning: {
		eyebrow: '01 / WHY IT WORKS',
		headline:
			'Why 11–250 person teams outgrow personal AI tabs and locked SaaS tools',
		word: 'key·stone',
		phonetic: '/ˈkēˌstōn/',
		partOfSpeech: 'noun · Architecture',
		definition:
			'Teams usually start by opening a browser tab and pasting a PDF into a personal AI account. The problem begins when staff at a growing company without an internal security team paste supplier agreements, board packets, or client records into tools leadership cannot monitor or restrict.',
		simLabel: 'Stability Check',
		simulateBtn: 'Remove Keystone',
		restoreBtn: 'Restore Keystone',
		archAria: 'Diagram showing stability with and without Keystone',
		keystoneLabel: 'KEYSTONE',
		statusFailure: 'PERSONAL TABS · FILES & ACCESS EXPOSED',
		statusLocked: 'LOCKED IN PLACE · FILES & PERMISSIONS ISOLATED',
		specs: [
			'Files stay strictly inside your company and department rules',
			'Answers cite exact pages and inspectable reasoning steps',
			'Switch between cloud AI keys and private servers anytime',
			'Accounts and billing remain in your company name',
		],
		invariants: [
			{ key: 'Department Rules', value: 'All members or Admins only' },
			{ key: 'File Formats', value: '12 business formats up to 25 MB' },
			{ key: 'Free Trial Tier', value: '25 chats & 3 PDFs/day (40p max)' },
			{ key: 'Model Hosting', value: 'OpenAI, Claude, Grok, or Private Server' },
			{ key: 'Asynx Accountability', value: '4-business-hour founder reply' },
		],
		failures: [
			{
				id: 'shadow',
				label: 'Personal AI Logins',
				note: 'Sensitive contracts and financial files leave company oversight in individual employee accounts.',
			},
			{
				id: 'unscoped',
				label: 'Open Shared Folders',
				note: 'Sensitive HR, legal, and leadership files sit exposed when a tool lacks admin-only department rules.',
			},
			{
				id: 'keys',
				label: 'Answers Without Page Numbers',
				note: 'Confident summaries arrive without clickable citations, forcing managers to re-read whole 40-page contracts.',
			},
			{
				id: 'opaque',
				label: 'Locked Vendor Billing',
				note: 'Packaged SaaS tools mark up monthly AI usage fees and block moving onto private servers later.',
			},
		],
	},
	liveExecution: {
		eyebrow: '03 / LIVE WORKSPACE',
		headline:
			'Inspect live page citations, department locks, and model switching before you sign up',
		subheadline:
			'Try the interactive workspace below. Each sample prompt shows the clickable page citations, step-by-step reasoning, admin-only department filters, and key or server controls built into Keystone.',
		sampleDemoLabel: 'Sample Workspace Demo',
		tablistAria: 'Select hosting option',
		pdfParserLabel: 'Reading Mode:',
		parserModes: {
			quality: 'Deep Tables',
			speed: 'Fast Text',
		},
		replayBtn: 'Replay',
		postures: [
			{
				id: 'sandbox',
				label: 'Guided Sandbox',
				subtitle: 'Test immediately · 25 chats and 3 PDFs/day (up to 40 pages per PDF)',
				gatewayLabel: 'Guided Sandbox Tier',
				credentialStep: '25 daily chats & 3 PDFs verified',
				endpointNote: 'Standard Evaluation Model',
			},
			{
				id: 'byok',
				label: 'Your AI Keys',
				subtitle: 'Connect OpenAI, Claude, or Grok keys · Encrypted at rest',
				gatewayLabel: 'Routed with Your Company Key',
				credentialStep: 'Encrypted company key unlocked',
				endpointNote: 'OpenAI · Anthropic · xAI',
			},
			{
				id: 'private',
				label: 'Private Server',
				subtitle: 'Run your own chat and indexing servers · Automatic model discovery',
				gatewayLabel: 'Your Self-Hosted Server',
				credentialStep: 'Private server models discovered',
				endpointNote: 'Private Chat + Private Indexing',
			},
		],
		scenarios: [
			{
				id: 'brief',
				label: 'Board Packet Brief',
				prompt:
					'Summarize Q3 operational risks and budget commitments across our board packet.',
				documentName: 'Q3_Board_Operations_Packet.pdf',
				retrievedSummary: 'Searched only inside your sample company vault',
				chunks: [
					{
						ref: 'Page 14 · Sec 4.2',
						excerpt:
							'Regional operations require dedicated capacity ahead of Q4 client onboarding.',
					},
					{
						ref: 'Page 19 · Sec 5.1',
						excerpt:
							'Single-company data separation remains mandatory for European and UK accounts.',
					},
				],
				reasoningSteps: [
					'Confirmed user belongs to Sample Company workspace',
					'Cross-checked Q3 spend footnotes against risk summary',
				],
				outputHeadline: 'Board Summary: Operations & Spend',
				outputBullets: [
					'Q4 capacity expansion is the main operational spend priority [Page 14].',
					'Isolated department file storage satisfies UK and EU client reviews [Page 19].',
				],
			},
			{
				id: 'contract',
				label: 'Vendor Contract Check',
				prompt:
					'Flag 90-day renewal traps and backup clauses in Sample_Vendor_MSA.pdf.',
				documentName: 'Sample_Vendor_MSA.pdf',
				retrievedSummary: 'Checked clauses, tables, and exhibits',
				chunks: [
					{
						ref: 'Page 7 · Sec 9.4',
						excerpt:
							'Contract renews for 24 months unless written notice is sent 90 days early.',
					},
					{
						ref: 'Page 11 · Exhibit B',
						excerpt:
							'Vendor may store backup logs outside the UK and EU during outages.',
					},
				],
				reasoningSteps: [
					'Reviewed renewal dates and legal exhibits',
					'Flagged 90-day notice window and backup storage terms',
				],
				outputHeadline: 'Contract Review: Two Priority Flags',
				outputBullets: [
					'24-month auto-renewal requires 90-day written cancellation notice [Page 7].',
					'Outage backup clause permits storage outside UK/EU regions [Page 11].',
				],
			},
			{
				id: 'audit',
				label: 'Department Access Check',
				prompt:
					'Show which files Finance and General Staff can access in our sample vault.',
				documentName: 'Company_Access_Policy_v4.pdf',
				retrievedSummary: 'Verified Admins-only vs All-members scoping',
				chunks: [
					{
						ref: 'Page 3 · Sec 2.1',
						excerpt:
							'General members view shared manuals while Finance & Board files stay Admins-only.',
					},
					{
						ref: 'Page 8 · Sec 3.3',
						excerpt:
							'Strict Grounding limits chat answers strictly to the selected department folder.',
					},
				],
				reasoningSteps: [
					'Checked active user role and Admins-only folder flags',
					'Applied Strict Grounding scope to selected department',
				],
				outputHeadline: 'Access Review: Department Boundaries Active',
				outputBullets: [
					'Admins-only folders block non-admin views and search automatically [Page 3].',
					'Strict Grounding restricts responses strictly to selected files [Page 8].',
				],
			},
		],
		col1Title: '01 · Role & Key Verification',
		col2Title: '02 · Department Vault Search',
		col3Title: '03 · Reasoning & Cited Answer',
		statusActive: 'VERIFIED',
		statusQueued: 'WAITING',
		statusScoped: 'ORG LOCKED',
		statusIndexing: 'SEARCHING',
		statusComplete: 'COMPLETE',
		statusDeliberating: 'CHECKING',
		clerkVerified: 'Organization Login Verified',
		bffVerify: 'Role & Department Checked',
		signedVia: 'Company Boundary Active',
		sourceLabel: 'File:',
		parserLabel: 'Mode:',
		tablesLayout: 'Tables & Layout',
		rapidChunks: 'Fast Text',
		namespaceLabel: 'Scope:',
		reasoningTraceLabel: 'How It Checked',
		bottomIsolationNote: 'Files stay strictly inside your organization',
		runWorkspaceCta: 'Start Free 25-Chat Sandbox',
	},
	architecture: {
		eyebrow: '05 / SECURITY & OWNERSHIP',
		headline:
			'Company-only isolation, encrypted AI keys or private servers, and 4-hour Asynx accountability',
		invariantPrefix: 'GUARANTEE',
		plateLabel: 'Control',
		inspectAriaPrefix: 'Inspect',
		chapters: [
			{
				id: 'routing',
				index: '01',
				title: 'Fail-Closed Provider Routing',
				summary:
					'Unverified providers stay disabled until connection tests pass. When you choose your own keys or private server, traffic never drops silently back to shared evaluation models.',
				invariant: 'No Silent Fallback',
			},
			{
				id: 'isolation',
				index: '02',
				title: 'Organization & Department Permissions Checked on Every Request',
				summary:
					'Server verification binds every request to your active organization and role. Employees cannot view Admins-only department files or query outside your vault.',
				invariant: 'Admins-Only & Dept Isolation',
			},
			{
				id: 'documents',
				index: '03',
				title: 'Encrypted Key Storage With No Browser Exposure',
				summary:
					'OpenAI, Claude, Grok, and private server tokens are encrypted at rest and never sent back to the browser in plaintext after saving. Error logs automatically redact secrets.',
				invariant: 'Zero Plaintext Keys Returned',
			},
			{
				id: 'reasoning',
				index: '04',
				title: 'Direct Asynx Ownership & Full Account Control',
				summary:
					'Built and maintained by Asynx, a senior technical team whose custom platforms operate 30+ enterprise accounts and 100,000+ daily records (5.0★ Clutch). Your AI accounts stay in your company name, with 4-business-hour replies.',
				invariant: '4-Hour Founder SLA',
			},
		],
	},
	footer: {
		eyebrow: '07 / GET STARTED',
		headline:
			'Test page-cited document search in our sandbox or on your own AI keys and servers',
		subheadline:
			'Open a free Guided Sandbox workspace right away, or talk directly with an Asynx founder about private server setup and department workflows.',
		primaryCta: 'Start Free 25-Chat Sandbox',
		secondaryCta: 'Sign In',
		contactCta: 'Book a Founder Walkthrough',
		tagline: 'Private company AI engineered by Asynx.',
		copyrightSuffix: 'Asynx',
		colArchitecture: 'Sections',
		colAccess: 'Get Started',
		colInvariants: 'Included Guarantees',
		createWorkspace: 'Start Free 25-Chat Sandbox',
		contactSales: 'Book a Founder Walkthrough',
		systemInvariants:
			'Free daily sandbox included · Switch between OpenAI/Claude/Grok keys and private servers anytime · 4-business-hour Asynx founder reply',
	},
	...enConversion,
};
