import type { Dictionary } from './types';

export const enConversion: Pick<
	Dictionary,
	'howItWorks' | 'useCases' | 'faq' | 'auth' | 'contact'
> = {
	howItWorks: {
		title:
			'Three steps from department folders to page-cited answers on your own keys or server',
		steps: [
			{
				step: '01',
				title: 'Organize files across 12 formats by department',
				detail:
					'Upload up to 25 MB per file across PDFs, Word contracts, Excel sheets, PowerPoint decks, CSVs, Markdown, JSON, YAML, TXT, and log files. Assign folders by department and mark sensitive files Admins only. Exact duplicate files are skipped automatically.',
			},
			{
				step: '02',
				title: 'Run the sandbox, your AI keys, or a self-hosted server',
				detail:
					'Start in the guided sandbox, connect encrypted OpenAI, Claude (Anthropic), or Grok (xAI) billing keys, or connect multiple self-hosted chat and document-indexing servers with automatic model discovery. Switch providers anytime while billing stays in your company name.',
			},
			{
				step: '03',
				title: 'Inspect exact page citations and reasoning checks',
				detail:
					'Choose fast reading for clean text or deep layout extraction for multi-column tables, Excel workbooks, slides, and scanned PDFs. Click any numbered citation inside an answer to inspect the exact source excerpt and the step-by-step reasoning trace behind it.',
			},
		],
	},
	useCases: {
		title:
			'How non-technical teams use Keystone across 12 document formats and 5 languages',
		headers: {
			workflow: 'Workflow',
			audience: 'Who Uses It',
			outcome: 'Concrete Outcome',
		},
		rows: [
			{
				workflow: 'Vendor Contracts & Renewals',
				audience: 'Managing Directors, Legal, Procurement',
				outcome:
					'Pull renewal windows, liability caps, and notice clauses across multi-page MSAs with clickable page excerpts and inspectable step-by-step checks.',
			},
			{
				workflow: 'Board Packets & Spend Reviews',
				audience: 'Founders, Finance Leads, COOs',
				outcome:
					'Cross-check quarterly spend tables and risk footnotes across Excel and PDF packets, then export a Markdown brief in one click.',
			},
			{
				workflow: 'Department SOPs & Admin Files',
				audience: 'Operations, HR, Clinic & Plant Heads',
				outcome:
					'Restrict compliance and HR records to admins while staff query approved operating manuals with exact page citations.',
			},
			{
				workflow: 'Field Manuals & Multi-Site Specs',
				audience: 'Hardware & Industrial Operations Teams',
				outcome:
					'Search service manuals, schedules, and log files across 12 formats in English, German, Arabic (full RTL), French, or Spanish.',
			},
		],
	},
	faq: {
		title:
			'Common questions from founders on private servers, AI billing keys, and file access',
		items: [
			{
				q: 'What does the free Guided Sandbox include?',
				a: 'The Guided Sandbox lets your team open an isolated organization workspace and test Keystone with 25 chat requests and 3 document uploads per day (40 pages per PDF max, 25 MB max file size, 10 requests per minute), with no credit card required.',
			},
			{
				q: 'Do uploaded files train external AI models?',
				a: 'When you connect your own OpenAI, Anthropic (Claude), or xAI (Grok) organization API keys, requests go through your own company API agreement rather than consumer chat plans. When you connect your own self-hosted chat and indexing servers, files stay inside your infrastructure. Use sample test files in the shared Guided Sandbox.',
			},
			{
				q: 'Can we use our own servers instead of cloud AI?',
				a: 'Yes. Organization admins can connect multiple self-hosted AI chat servers plus a separate private document-indexing server in Settings. Keystone queries your server automatically to list available models, verifies URLs before saving, and provides manual model entry when auto-listing is disabled.',
			},
			{
				q: 'How does Keystone separate sensitive company documents across teams?',
				a: 'Documents can live inside a single chat thread or inside your persistent Knowledge Vault organized by department. Admins can tag sensitive files as Admins only so regular members cannot view or search them, and users can turn on Strict Grounding so answers rely only on selected files or folders.',
			},
			{
				q: 'What file types and languages are supported?',
				a: 'Keystone indexes 12 business formats up to 25 MB: .pdf, .docx, .xlsx, .pptx, .txt, .md, .markdown, .csv, .json, .yml, .yaml, and .log, skipping exact duplicate uploads automatically. The workspace runs in English, German, Arabic (full right-to-left layout), French, and Spanish.',
			},
			{
				q: 'Can Asynx customize or deploy Keystone inside our environment?',
				a: 'Yes. Asynx works directly with founders as a senior technical partner to deploy private instances, integrate internal company workflows, or take over broader product builds. Clients retain full code and infrastructure ownership, with inbound replies within 4 business hours.',
			},
		],
	},
	auth: {
		backLabel: 'Keystone',
		byAsynx: 'by Asynx',
		subtitle: 'Private company AI workspace',
		evaluatingPrompt: 'Want a guided setup for your team?',
		requestDemoCta: 'Book a Founder Walkthrough',
		complianceLine:
			'12 File Formats · Department-Locked Access · Your Keys or Private Server',
		previewBadge: 'WORKSPACE PREVIEW',
		previews: [
			{
				id: 'chat',
				caption: 'Cited Answers From Your Files',
				tag: 'Document Search',
				imageSrc: '/images/showcase/keystone-chat-preview.jpg',
			},
			{
				id: 'models',
				caption: 'OpenAI, Claude, Grok, or Private',
				tag: 'Model Choice',
				imageSrc: '/images/showcase/keystone-models-preview.jpg',
			},
			{
				id: 'settings',
				caption: 'Strict Company Access Control',
				tag: 'Privacy Control',
				imageSrc: '/images/showcase/keystone-settings-preview.jpg',
			},
		],
	},
	contact: {
		eyebrow: 'TALK TO ASYNX',
		title: 'Put serious AI and software in dependable hands.',
		subtitle:
			'Speak directly with the Asynx founders about deploying Keystone for your team or taking full ownership of your software roadmap.',
		trustTitle: 'Why Founders Work With Asynx',
		trustPoints: [
			{
				title: 'Senior, founder-led execution',
				detail:
					'You work directly with the team that plans, builds, and stays accountable after launch.',
			},
			{
				title: 'Proven operational track record',
				detail:
					'5.0★ Clutch rating, 30+ active enterprise client accounts, and 100,000+ daily records processed.',
			},
			{
				title: 'Under 10-day live takeovers',
				detail:
					'Trusted across healthcare operations, legal, logistics, and connected hardware operations.',
			},
			{
				title: '4-business-hour reply & full ownership',
				detail:
					'Clients retain full code and infrastructure accounts under their own company name.',
			},
		],
		posturesTitle: 'How You Can Deploy Keystone',
		postures: [
			{
				label: 'Guided Sandbox',
				detail: '25 daily chats and 3 PDF uploads (up to 40 pages), no card required.',
			},
			{
				label: 'Your Own AI Keys',
				detail: 'Connect your company OpenAI, Claude, or Grok billing directly.',
			},
			{
				label: 'Private Server Hosting',
				detail:
					'Run on your own self-hosted chat and indexing servers with automatic model discovery.',
			},
		],
		form: {
			nameLabel: 'Full Name',
			namePlaceholder: 'Sarah Jenkins',
			emailLabel: 'Work Email',
			emailPlaceholder: 'sarah@company.com',
			companyLabel: 'Company',
			companyPlaceholder: 'Meridian Operations Ltd',
			roleLabel: 'Role / Title',
			rolePlaceholder: 'Founder / Managing Director',
			phoneLabel: 'Phone (Optional)',
			phonePlaceholder: '+44 20 7946 0000',
			teamSizeLabel: 'Team Size',
			teamSizePlaceholder: 'Select team size',
			teamSizeOptions: [
				{ value: '1-10', label: '1–10 seats' },
				{ value: '11-50', label: '11–50 seats' },
				{ value: '51-250', label: '51–250 seats' },
				{ value: '251-1000', label: '251–1,000 seats' },
				{ value: '1000+', label: '1,000+ seats' },
			],
			deploymentLabel: 'What are you exploring?',
			deploymentOptions: [
				{ value: 'cloud_byok', label: 'Keystone with Our Own AI Keys' },
				{ value: 'private_mlx', label: 'Keystone on a Private Server' },
				{ value: 'managed_sandbox', label: 'Guided Keystone Trial' },
				{
					value: 'enterprise_evaluation',
					label: 'Custom AI / Software Build with Asynx',
				},
			],
			messageLabel: 'What do you want to solve?',
			messagePlaceholder:
				'Tell us about your team, document workflows, or software goals...',
			submitBtn: 'Book a Founder Walkthrough',
			submittingBtn: 'Sending...',
			privacyNote: 'Used strictly to coordinate your inquiry and walkthrough.',
		},
		validation: {
			nameRequired: 'Please enter your full name (at least 2 characters).',
			emailInvalid: 'Please enter a valid work email address.',
			companyRequired: 'Please enter your company name.',
			messageRequired:
				'Please share a short note about what you want to solve (at least 10 characters).',
		},
		success: {
			title: 'Inquiry received.',
			description:
				'Thank you. An Asynx founder will review your note and reply within 4 business hours.',
			emailNote: 'Confirmation sent from noreply@asynx.in.',
			sendAnotherBtn: 'Send Another Note',
			backHomeBtn: 'Return to Keystone',
		},
		error: {
			generic: 'Unable to send right now. Please try again.',
			rateLimit: 'Too many requests. Please wait a moment and try again.',
		},
	},
};
