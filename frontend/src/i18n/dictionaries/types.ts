import type {
	DeploymentPostureId,
	ParserModeId,
} from '@/src/features/landing/data/landingContent';

export interface ShowcaseTabItem {
	id: 'chat' | 'models' | 'settings';
	label: string;
	badge: string;
	caption: string;
	imageSrc: string;
}

export interface Dictionary {
	locale: {
		label: string;
		switcherLabel: string;
	};
	masthead: {
		brand: string;
		byAsynx: string;
		nav: {
			meaning: string;
			showcase: string;
			liveTrace: string;
			architecture: string;
			contact: string;
		};
		actions: {
			signIn: string;
			startEvaluating: string;
		};
		aria: {
			scrollTop: string;
			primaryNav: string;
		};
	};
	hero: {
		eyebrow: string;
		headline: string;
		subheadline: string;
		primaryCta: string;
		ctaMicrocopy: string;
		secondaryCta: string;
		contactCta: string;
		invariantsLine: string;
		complianceChips: readonly string[];
	};
	archInstrument: {
		leftSpanLabel: string;
		rightSpanLabel: string;
		apexLoadLabel: string;
		clickHint: string;
		ariaLabel: string;
		stones: Record<
			| 'left-1'
			| 'left-2'
			| 'left-3'
			| 'left-4'
			| 'apex'
			| 'right-1'
			| 'right-2'
			| 'right-3'
			| 'right-4',
			{
				shortLabel: string;
				title: string;
				marginalia: string;
			}
		>;
	};
	showcase: {
		eyebrow: string;
		headline: string;
		subheadline: string;
		custodyStrip: string;
		postureBar: readonly string[];
		tabs: readonly ShowcaseTabItem[];
		contactPrompt: string;
		contactLink: string;
	};
	meaning: {
		eyebrow: string;
		headline: string;
		word: string;
		phonetic: string;
		partOfSpeech: string;
		definition: string;
		simLabel: string;
		simulateBtn: string;
		restoreBtn: string;
		archAria: string;
		keystoneLabel: string;
		statusFailure: string;
		statusLocked: string;
		specs: readonly string[];
		invariants: readonly { key: string; value: string }[];
		failures: readonly { id: string; label: string; note: string }[];
	};
	liveExecution: {
		eyebrow: string;
		headline: string;
		subheadline: string;
		sampleDemoLabel: string;
		tablistAria: string;
		pdfParserLabel: string;
		parserModes: Record<ParserModeId, string>;
		replayBtn: string;
		postures: readonly {
			id: DeploymentPostureId;
			label: string;
			subtitle: string;
			gatewayLabel: string;
			credentialStep: string;
			endpointNote: string;
		}[];
		scenarios: readonly {
			id: string;
			label: string;
			prompt: string;
			documentName: string;
			retrievedSummary: string;
			chunks: readonly { ref: string; excerpt: string }[];
			reasoningSteps: readonly string[];
			outputHeadline: string;
			outputBullets: readonly string[];
		}[];
		col1Title: string;
		col2Title: string;
		col3Title: string;
		statusActive: string;
		statusQueued: string;
		statusScoped: string;
		statusIndexing: string;
		statusComplete: string;
		statusDeliberating: string;
		clerkVerified: string;
		bffVerify: string;
		signedVia: string;
		sourceLabel: string;
		parserLabel: string;
		tablesLayout: string;
		rapidChunks: string;
		namespaceLabel: string;
		reasoningTraceLabel: string;
		bottomIsolationNote: string;
		runWorkspaceCta: string;
	};
	architecture: {
		eyebrow: string;
		headline: string;
		invariantPrefix: string;
		plateLabel: string;
		inspectAriaPrefix: string;
		chapters: readonly {
			id: string;
			index: string;
			title: string;
			summary: string;
			invariant: string;
		}[];
	};
	footer: {
		eyebrow: string;
		headline: string;
		subheadline: string;
		primaryCta: string;
		secondaryCta: string;
		contactCta: string;
		tagline: string;
		copyrightSuffix: string;
		colArchitecture: string;
		colAccess: string;
		colInvariants: string;
		createWorkspace: string;
		contactSales: string;
		systemInvariants: string;
	};
	howItWorks: {
		title: string;
		steps: readonly {
			step: string;
			title: string;
			detail: string;
		}[];
	};
	useCases: {
		title: string;
		headers: {
			workflow: string;
			audience: string;
			outcome: string;
		};
		rows: readonly {
			workflow: string;
			audience: string;
			outcome: string;
		}[];
	};
	faq: {
		title: string;
		items: readonly {
			q: string;
			a: string;
		}[];
	};
	auth: {
		backLabel: string;
		byAsynx: string;
		subtitle: string;
		evaluatingPrompt: string;
		requestDemoCta: string;
		complianceLine: string;
		previewBadge: string;
		previews: readonly {
			id: string;
			caption: string;
			tag: string;
			imageSrc: string;
		}[];
	};
	contact: {
		eyebrow: string;
		title: string;
		subtitle: string;
		trustTitle: string;
		trustPoints: readonly { title: string; detail: string }[];
		posturesTitle: string;
		postures: readonly { label: string; detail: string }[];
		form: {
			nameLabel: string;
			namePlaceholder: string;
			emailLabel: string;
			emailPlaceholder: string;
			companyLabel: string;
			companyPlaceholder: string;
			roleLabel: string;
			rolePlaceholder: string;
			phoneLabel: string;
			phonePlaceholder: string;
			teamSizeLabel: string;
			teamSizePlaceholder: string;
			teamSizeOptions: readonly { value: string; label: string }[];
			deploymentLabel: string;
			deploymentOptions: readonly { value: string; label: string }[];
			messageLabel: string;
			messagePlaceholder: string;
			submitBtn: string;
			submittingBtn: string;
			privacyNote: string;
		};
		validation: {
			nameRequired: string;
			emailInvalid: string;
			companyRequired: string;
			messageRequired: string;
		};
		success: {
			title: string;
			description: string;
			emailNote: string;
			sendAnotherBtn: string;
			backHomeBtn: string;
		};
		error: {
			generic: string;
			rateLimit: string;
		};
	};
}
