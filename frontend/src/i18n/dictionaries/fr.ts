import type { Dictionary } from './types';
import { frConversion } from './fr.conversion';

export const fr: Dictionary = {
	locale: {
		label: 'Français',
		switcherLabel: 'Langue',
	},
	masthead: {
		brand: 'Keystone',
		byAsynx: '/ Asynx',
		nav: {
			meaning: 'Pourquoi ça marche',
			showcase: 'Fonctionnement',
			liveTrace: 'Cas d’usage',
			architecture: 'Sécurité',
			contact: 'Contact',
		},
		actions: {
			signIn: 'Connexion',
			startEvaluating: 'Essai gratuit 25 échanges',
		},
		aria: {
			scrollTop: 'Revenir en haut de Keystone',
			primaryNav: 'Navigation principale',
		},
	},
	hero: {
		eyebrow: 'IA cloisonnée par service pour équipes non techniques de 11 à 250 personnes',
		headline:
			'Réponses sourcées par page sur 12 formats de fichiers, avec vos clés OpenAI, Claude ou Grok ou votre propre serveur.',
		subheadline:
			'Conçu pour les équipes de 11 à 250 personnes sans service informatique interne. Classez contrats, tableurs et guides par département, vérifiez chaque réponse via les numéros de page et étapes de raisonnement, et passez librement de vos clés IA à vos serveurs privés. Soutenu directement par les ingénieurs Asynx.',
		primaryCta: 'Essai gratuit 25 échanges',
		ctaMicrocopy:
			'Inclut 25 échanges et 3 envois de fichiers par jour (jusqu’à 40 pages par PDF). Sans carte bancaire.',
		secondaryCta: 'Voir l’exemple en direct',
		contactCta: 'Réserver un échange fondateur',
		invariantsLine:
			'Développé par Asynx (5.0★ Clutch · 30+ plateformes clients opérées) · Réponse sous 4 heures ouvrées',
		complianceChips: [
			'12 formats supportés',
			'Dossiers Admins uniquement',
			'Vos clés ou serveur privé',
			'Citations cliquables',
		],
	},
	archInstrument: {
		leftSpanLabel: 'MODÈLES IA',
		rightSpanLabel: 'GARANTIES INTERNES',
		apexLoadLabel: 'CENTRE DE CONTRÔLE',
		clickHint: 'Cliquez sur un bloc pour voir comment il protège votre entreprise',
		ariaLabel:
			'Schéma montrant comment Keystone relie les modèles IA aux garanties de confidentialité',
		stones: {
			'left-1': {
				shortLabel: 'OpenAI',
				title: 'Modèles OpenAI',
				marginalia: 'Exécutez les modèles OpenAI validés sous votre compte.',
			},
			'left-2': {
				shortLabel: 'Claude',
				title: 'Anthropic Claude',
				marginalia:
					'Analyse approfondie des contrats et rapports avec suivi clair.',
			},
			'left-3': {
				shortLabel: 'Grok',
				title: 'xAI Grok',
				marginalia: 'Réponses rapides gérées au sein du même espace protégé.',
			},
			'left-4': {
				shortLabel: 'Serveur Privé',
				title: 'Votre propre serveur privé',
				marginalia:
					'Connectez plusieurs serveurs de chat et d’indexation avec détection auto des modèles.',
			},
			apex: {
				shortLabel: 'KEYSTONE',
				title: 'Couche de contrôle Keystone',
				marginalia:
					'Réunit modèles, fichiers d’entreprise et droits par service sous un même toit.',
			},
			'right-1': {
				shortLabel: 'Fichiers isolés',
				title: 'Base interne dédiée',
				marginalia:
					'Vos documents restent cloisonnés et ne se mélangent jamais.',
			},
			'right-2': {
				shortLabel: '12 formats',
				title: 'Tableaux & Scans',
				marginalia:
					'Lit contrats denses, tableurs Excel, diapositives et PDF scannés.',
			},
			'right-3': {
				shortLabel: 'Vos clés API',
				title: 'Clés chiffrées',
				marginalia:
					'Vos clés OpenAI, Claude et Grok restent chiffrées au repos.',
			},
			'right-4': {
				shortLabel: 'Accès équipe',
				title: 'Droits Admins & Services',
				marginalia:
					'Limitez les dossiers RH, financiers ou juridiques aux administrateurs.',
			},
		},
	},
	showcase: {
		eyebrow: 'DANS KEYSTONE',
		headline: 'Pensé pour les opérations réelles, pas pour des démos techniques.',
		subheadline:
			'Explorez l’espace ci-dessous. Chaque vue montre les citations cliquables, les filtres par service et le choix des clés ou serveurs.',
		custodyStrip: '12 formats · Cloisonnement par service · Citations par page',
		postureBar: [
			'Bac à sable 25 échanges',
			'Vos propres clés IA',
			'Serveur privé dédié',
		],
		tabs: [
			{
				id: 'chat',
				label: 'Synthèses documentaires vérifiées',
				badge: 'Citations par page',
				caption:
					'Importez contrats, rapports ou procédures et obtenez des réponses sourcées.',
				imageSrc: '/images/showcase/keystone-chat-preview.jpg',
			},
			{
				id: 'models',
				label: 'Vos clés ou serveur privé',
				badge: 'Modèles flexibles',
				caption:
					'Passez d’OpenAI à Claude, Grok ou vos serveurs privés avec détection auto.',
				imageSrc: '/images/showcase/keystone-models-preview.jpg',
			},
			{
				id: 'settings',
				label: 'Contrôle équipe & données',
				badge: 'Contrôle admin',
				caption:
					'Gérez les dossiers réservés aux admins, vos clés et vos règles d’accès.',
				imageSrc: '/images/showcase/keystone-settings-preview.jpg',
			},
		],
		contactPrompt: 'Vous évaluez Keystone ou des flux IA sur mesure ?',
		contactLink: 'Réserver un échange fondateur',
	},
	meaning: {
		eyebrow: '01 / POURQUOI ÇA MARCHE',
		headline:
			'Pourquoi les équipes de 11 à 250 personnes dépassent les onglets personnels et les SaaS figés',
		word: 'clé de voûte',
		phonetic: '/kle də vut/',
		partOfSpeech: 'nom · Architecture',
		definition:
			'Les équipes commencent souvent par coller un PDF dans un compte IA personnel. Le risque démarre quand des collaborateurs sans équipe sécurité dédiée y déposent contrats fournisseurs, dossiers de direction ou données clients.',
		simLabel: 'Test de stabilité',
		simulateBtn: 'Retirer Keystone',
		restoreBtn: 'Remettre Keystone',
		archAria: 'Schéma montrant la stabilité avec et sans Keystone',
		keystoneLabel: 'KEYSTONE',
		statusFailure: 'ONGLES PERSONNELS · FICHIERS & ACCÈS EXPOSÉS',
		statusLocked: 'VERROUILLÉ · FICHIERS & DROITS CLOISONNÉS',
		specs: [
			'Les fichiers restent strictement soumis aux règles de votre société',
			'Les réponses citent les pages exactes et étapes de contrôle',
			'Passez librement de vos clés IA à vos serveurs privés',
			'Comptes et facturation restent au nom de votre entreprise',
		],
		invariants: [
			{ key: 'Droits par service', value: 'Tous membres ou Admins seuls' },
			{ key: 'Formats acceptés', value: '12 formats pro jusqu’à 25 Mo' },
			{ key: 'Essai gratuit', value: '25 échanges & 3 PDF/jour (max 40 p.)' },
			{ key: 'Hébergement IA', value: 'OpenAI, Claude, Grok ou serveur privé' },
			{ key: 'Réponse Asynx', value: 'Sous 4 heures ouvrées' },
		],
		failures: [
			{
				id: 'shadow',
				label: 'Comptes IA personnels',
				note: 'Contrats et chiffres clés sortent du contrôle de l’entreprise via des comptes individuels.',
			},
			{
				id: 'unscoped',
				label: 'Dossiers partagés ouverts',
				note: 'Les dossiers RH, juridiques et de direction restent visibles sans règle Admins uniquement.',
			},
			{
				id: 'keys',
				label: 'Réponses sans numéro de page',
				note: 'Des résumés sans lien cliquable obligent à relire tout un contrat de 40 pages.',
			},
			{
				id: 'opaque',
				label: 'Facturation verrouillée',
				note: 'Les outils SaaS classiques majorent l’usage IA et bloquent le passage sur serveur privé.',
			},
		],
	},
	liveExecution: {
		eyebrow: '03 / ESPACE EN DIRECT',
		headline:
			'Inspectez citations par page, blocages par service et changement de modèle avant inscription',
		subheadline:
			'Testez l’espace interactif ci-dessous. Chaque exemple illustre les citations cliquables, les étapes de contrôle, les filtres admins et le choix des clés ou serveurs.',
		sampleDemoLabel: 'Démo sur espace exemple',
		tablistAria: 'Choisir le mode d’hébergement',
		pdfParserLabel: 'Mode de lecture :',
		parserModes: {
			quality: 'Tableaux complets',
			speed: 'Texte rapide',
		},
		replayBtn: 'Rejouer',
		postures: [
			{
				id: 'sandbox',
				label: 'Bac à sable guidé',
				subtitle: 'Tester tout de suite · 25 échanges et 3 PDF/jour (40 p. max)',
				gatewayLabel: 'Environnement Bac à sable',
				credentialStep: 'Quota 25 échanges & 3 PDF vérifié',
				endpointNote: 'Modèle d’évaluation standard',
			},
			{
				id: 'byok',
				label: 'Vos clés IA',
				subtitle: 'Connectez OpenAI, Claude ou Grok · Chiffrement au repos',
				gatewayLabel: 'Routé avec votre clé société',
				credentialStep: 'Clé chiffrée déverrouillée',
				endpointNote: 'OpenAI · Anthropic · xAI',
			},
			{
				id: 'private',
				label: 'Serveur privé',
				subtitle: 'Vos serveurs chat & indexation · Détection auto des modèles',
				gatewayLabel: 'Votre serveur hébergé',
				credentialStep: 'Modèles du serveur privé détectés',
				endpointNote: 'Chat privé + Indexation privée',
			},
		],
		scenarios: [
			{
				id: 'brief',
				label: 'Synthèse Direction',
				prompt:
					'Résumez les risques opérationnels et budgets du dossier T3.',
				documentName: 'Q3_Board_Operations_Packet.pdf',
				retrievedSummary: 'Recherche limitée à votre coffre exemple',
				chunks: [
					{
						ref: 'Page 14 · Sec 4.2',
						excerpt:
							'Les opérations régionales exigent une capacité dédiée avant les lancements T4.',
					},
					{
						ref: 'Page 19 · Sec 5.1',
						excerpt:
							'Le cloisonnement strict par société reste obligatoire en Europe et au Royaume-Uni.',
					},
				],
				reasoningSteps: [
					'Appartenance à l’espace exemple confirmée',
					'Budget T3 rapproché du registre des risques',
				],
				outputHeadline: 'Synthèse : Opérations & Budget',
				outputBullets: [
					'L’extension de capacité T4 est la priorité budgétaire [Page 14].',
					'Le stockage isolé répond aux revues clients UE et UK [Page 19].',
				],
			},
			{
				id: 'contract',
				label: 'Vérification Contrat',
				prompt:
					'Signalez les reconductions 90 jours et clauses de secours dans Sample_Vendor_MSA.pdf.',
				documentName: 'Sample_Vendor_MSA.pdf',
				retrievedSummary: 'Clauses, tableaux et annexes analysés',
				chunks: [
					{
						ref: 'Page 7 · Sec 9.4',
						excerpt:
							'Reconduction automatique de 24 mois sauf préavis écrit de 90 jours.',
					},
					{
						ref: 'Page 11 · Annexe B',
						excerpt:
							'Le prestataire peut stocker des sauvegardes hors UE en cas de panne.',
					},
				],
				reasoningSteps: [
					'Échéances et annexes juridiques vérifiées',
					'Préavis de 90 jours et clause de secours signalés',
				],
				outputHeadline: 'Revue Contrat : Deux alertes clés',
				outputBullets: [
					'Engagement tacite de 24 mois sans préavis écrit à 90 jours [Page 7].',
					'La clause de secours autorise un stockage hors UE/UK [Page 11].',
				],
			},
			{
				id: 'audit',
				label: 'Contrôle des accès',
				prompt:
					'Montrez quels fichiers la Finance et les équipes générales peuvent voir.',
				documentName: 'Politique_Acces_v4.pdf',
				retrievedSummary: 'Règles Admins seuls vs Tous membres vérifiées',
				chunks: [
					{
						ref: 'Page 3 · Sec 2.1',
						excerpt:
							'Les membres voient les guides partagés; Finance et Direction restent Admins seuls.',
					},
					{
						ref: 'Page 8 · Sec 3.3',
						excerpt:
							'Le mode strict limite chaque réponse aux seuls dossiers sélectionnés.',
					},
				],
				reasoningSteps: [
					'Rôle utilisateur et drapeaux Admins seuls vérifiés',
					'Ancrage strict appliqué au département choisi',
				],
				outputHeadline: 'Revue d’accès : Limites actives',
				outputBullets: [
					'Les dossiers Admins seuls bloquent automatiquement les accès non autorisés [Page 3].',
					'L’ancrage strict restreint les réponses aux fichiers sélectionnés [Page 8].',
				],
			},
		],
		col1Title: '01 · Vérification rôle & clé',
		col2Title: '02 · Recherche par service',
		col3Title: '03 · Contrôle & Réponse sourcée',
		statusActive: 'VÉRIFIÉ',
		statusQueued: 'EN ATTENTE',
		statusScoped: 'VERROUILLÉ',
		statusIndexing: 'RECHERCHE',
		statusComplete: 'TERMINÉ',
		statusDeliberating: 'CONTRÔLE',
		clerkVerified: 'Connexion société vérifiée',
		bffVerify: 'Rôle & service contrôlés',
		signedVia: 'Périmètre société actif',
		sourceLabel: 'Fichier :',
		parserLabel: 'Mode :',
		tablesLayout: 'Tableaux & Mise en page',
		rapidChunks: 'Texte rapide',
		namespaceLabel: 'Périmètre :',
		reasoningTraceLabel: 'Étapes de contrôle',
		bottomIsolationNote: 'Vos fichiers restent strictement internes',
		runWorkspaceCta: 'Essai gratuit 25 échanges',
	},
	architecture: {
		eyebrow: '05 / SÉCURITÉ & PROPRIÉTÉ',
		headline:
			'Cloisonnement par entreprise, clés chiffrées ou serveurs privés et réponse Asynx en 4 heures',
		invariantPrefix: 'GARANTIE',
		plateLabel: 'Contrôle',
		inspectAriaPrefix: 'Inspecter',
		chapters: [
			{
				id: 'routing',
				index: '01',
				title: 'Routage strict sans bascule cachée',
				summary:
					'Les fournisseurs non testés restent désactivés. Avec vos clés ou votre serveur privé, le trafic ne bascule jamais en silence vers des modèles partagés.',
				invariant: 'Zéro bascule silencieuse',
			},
			{
				id: 'isolation',
				index: '02',
				title: 'Permissions société et service vérifiées à chaque requête',
				summary:
					'La vérification serveur lie chaque action à votre organisation et votre rôle. Un membre ne voit pas les dossiers Admins seuls.',
				invariant: 'Isolation Admins & Services',
			},
			{
				id: 'documents',
				index: '03',
				title: 'Stockage chiffré des clés sans exposition navigateur',
				summary:
					'Vos clés OpenAI, Claude, Grok et serveur privé sont chiffrées au repos et jamais renvoyées en clair au navigateur après sauvegarde.',
				invariant: 'Aucune clé en clair renvoyée',
			},
			{
				id: 'reasoning',
				index: '04',
				title: 'Propriété directe et suivi par les ingénieurs Asynx',
				summary:
					'Conçu par Asynx, dont les plateformes opèrent 30+ comptes clients et plus de 100 000 dossiers par jour (5.0★ Clutch). Vos comptes restent à votre nom avec réponse sous 4 heures ouvrées.',
				invariant: 'SLA fondateur 4 heures',
			},
		],
	},
	footer: {
		eyebrow: '07 / COMMENCER',
		headline:
			'Testez la recherche sourcée par page dans notre bac à sable ou sur vos clés et serveurs',
		subheadline:
			'Ouvrez votre espace d’essai gratuit dès maintenant ou échangez directement avec un fondateur Asynx sur l’hébergement privé.',
		primaryCta: 'Essai gratuit 25 échanges',
		secondaryCta: 'Connexion',
		contactCta: 'Réserver un échange fondateur',
		tagline: 'IA privée d’entreprise par Asynx.',
		copyrightSuffix: 'Asynx',
		colArchitecture: 'Sections',
		colAccess: 'Démarrer',
		colInvariants: 'Garanties incluses',
		createWorkspace: 'Essai gratuit 25 échanges',
		contactSales: 'Réserver un échange fondateur',
		systemInvariants:
			'Bac à sable quotidien gratuit · Bascule libre entre clés OpenAI/Claude/Grok et serveurs privés · Réponse Asynx sous 4h ouvrées',
	},
	...frConversion,
};
