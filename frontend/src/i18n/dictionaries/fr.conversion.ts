import type { Dictionary } from './types';

export const frConversion: Pick<
	Dictionary,
	'howItWorks' | 'useCases' | 'faq' | 'auth' | 'contact'
> = {
	howItWorks: {
		title:
			'Trois étapes des dossiers par service aux réponses sourcées sur vos clés ou votre serveur',
		steps: [
			{
				step: '01',
				title: 'Organisez 12 formats de fichiers par département',
				detail:
					'Importez jusqu’à 25 Mo par fichier (PDF, Word, Excel, PowerPoint, CSV, Markdown, JSON, YAML, TXT et logs). Classez par département et marquez les fichiers sensibles Admins seuls. Les doublons exacts sont ignorés automatiquement.',
			},
			{
				step: '02',
				title: 'Utilisez le bac à sable, vos clés IA ou un serveur privé',
				detail:
					'Démarrez dans le bac à sable guidé, connectez vos clés chiffrées OpenAI, Claude ou Grok, ou reliez plusieurs serveurs de chat et d’indexation avec détection automatique des modèles. La facturation reste au nom de votre société.',
			},
			{
				step: '03',
				title: 'Vérifiez chaque page citée et le raisonnement',
				detail:
					'Choisissez la lecture rapide pour les textes simples ou l’extraction détaillée pour tableaux, classeurs Excel, diapositives et scans. Cliquez sur chaque citation numérotée pour voir l’extrait exact et les étapes de contrôle.',
			},
		],
	},
	useCases: {
		title:
			'Comment les équipes non techniques utilisent Keystone sur 12 formats et 5 langues',
		headers: {
			workflow: 'Cas d’usage',
			audience: 'Utilisateurs',
			outcome: 'Bénéfice concret',
		},
		rows: [
			{
				workflow: 'Contrats fournisseurs & échéances',
				audience: 'Direction, Juridique, Achats',
				outcome:
					'Extrayez reconductions, plafonds et préavis sur de longs contrats avec pages cliquables et étapes de contrôle vérifiables.',
			},
			{
				workflow: 'Dossiers comité & budgets',
				audience: 'Fondateurs, Finance, Direction',
				outcome:
					'Croisez tableaux de dépenses et notes de risques sur Excel et PDF puis exportez une synthèse Markdown en un clic.',
			},
			{
				workflow: 'Procédures internes & dossiers Admins',
				audience: 'Opérations, RH, Direction de site',
				outcome:
					'Réservez conformité et RH aux admins pendant que les équipes consultent les manuels validés avec citations exactes.',
			},
			{
				workflow: 'Manuels terrain & spécifications',
				audience: 'Équipes industrielles & matérielles',
				outcome:
					'Interrogez guides, plannings et logs sur 12 formats en français, anglais, allemand, arabe (RTL) ou espagnol.',
			},
		],
	},
	faq: {
		title:
			'Questions fréquentes des dirigeants sur les serveurs privés, les clés IA et l’accès aux fichiers',
		items: [
			{
				q: 'Que comprend le bac à sable gratuit ?',
				a: 'Le bac à sable guidé permet à votre équipe d’ouvrir un espace isolé avec 25 échanges et 3 envois de documents par jour (40 pages max par PDF, 25 Mo max par fichier, 10 requêtes/minute), sans carte bancaire.',
			},
			{
				q: 'Les fichiers envoyés entraînent-ils des modèles externes ?',
				a: 'Avec vos propres clés API OpenAI, Anthropic ou xAI, les requêtes passent par votre contrat société plutôt que des offres grand public. Avec vos propres serveurs chat et d’indexation, vos fichiers restent dans votre infrastructure. Utilisez des documents tests dans le bac à sable.',
			},
			{
				q: 'Pouvons-nous utiliser nos propres serveurs plutôt que le cloud ?',
				a: 'Oui. Les administrateurs peuvent configurer plusieurs serveurs de chat auto-hébergés et un serveur d’indexation documentaire dédié dans les réglages. Keystone détecte automatiquement les modèles disponibles et permet aussi la saisie manuelle.',
			},
			{
				q: 'Comment Keystone sépare-t-il les documents sensibles entre équipes ?',
				a: 'Les fichiers vivent soit dans un fil précis soit dans le coffre persistant par département. Les admins peuvent marquer un document Admins seuls, et les utilisateurs peuvent activer l’ancrage strict pour limiter les réponses aux dossiers sélectionnés.',
			},
			{
				q: 'Quels formats de fichiers et quelles langues sont supportés ?',
				a: 'Keystone indexe 12 formats jusqu’à 25 Mo (.pdf, .docx, .xlsx, .pptx, .txt, .md, .markdown, .csv, .json, .yml, .yaml, .log) en ignorant les doublons exacts. L’interface existe en français, anglais, allemand, arabe (RTL) et espagnol.',
			},
			{
				q: 'Asynx peut-il adapter ou déployer Keystone chez nous ?',
				a: 'Oui. Asynx travaille directement avec les dirigeants pour déployer des instances privées, connecter vos sources internes ou reprendre des développements produits. Vous gardez tout le code et les comptes, avec réponse en 4 heures ouvrées.',
			},
		],
	},
	auth: {
		backLabel: 'Keystone',
		byAsynx: 'par Asynx',
		subtitle: 'Espace IA privé d’entreprise',
		evaluatingPrompt: 'Besoin d’un accompagnement pour votre équipe ?',
		requestDemoCta: 'Réserver un échange fondateur',
		complianceLine:
			'12 formats · Accès cloisonné par service · Vos clés ou serveur privé',
		previewBadge: 'APERÇU DE L’ESPACE',
		previews: [
			{
				id: 'chat',
				caption: 'Réponses sourcées depuis vos fichiers',
				tag: 'Recherche interne',
				imageSrc: '/images/showcase/keystone-chat-preview.jpg',
			},
			{
				id: 'models',
				caption: 'OpenAI, Claude, Grok ou Privé',
				tag: 'Choix des modèles',
				imageSrc: '/images/showcase/keystone-models-preview.jpg',
			},
			{
				id: 'settings',
				caption: 'Contrôle d’accès et confidentialité',
				tag: 'Sécurité société',
				imageSrc: '/images/showcase/keystone-settings-preview.jpg',
			},
		],
	},
	contact: {
		eyebrow: 'PARLER À ASYNX',
		title: 'Confiez votre IA et votre logiciel à des mains fiables.',
		subtitle:
			'Échangez directement avec les fondateurs d’Asynx pour déployer Keystone dans votre équipe ou confier votre feuille de route logicielle.',
		trustTitle: 'Pourquoi les dirigeants choisissent Asynx',
		trustPoints: [
			{
				title: 'Pilotage senior par les fondateurs',
				detail:
					'Vous échangez avec l’équipe qui planifie, construit et reste responsable après le lancement.',
			},
			{
				title: 'Résultats opérationnels prouvés',
				detail:
					'Note 5.0★ sur Clutch, 30+ comptes clients opérés et plus de 100 000 dossiers traités par jour.',
			},
			{
				title: 'Reprise complète en moins de 10 jours',
				detail:
					'Éprouvé dans la santé, le juridique, la logistique et l’industrie connectée.',
			},
			{
				title: 'Réponse en 4h ouvrées & pleine propriété',
				detail:
					'Vous conservez le code et les comptes d’infrastructure directement au nom de votre entreprise.',
			},
		],
		posturesTitle: 'Options de déploiement',
		postures: [
			{
				label: 'Bac à sable guidé',
				detail: '25 échanges/jour et 3 PDF (max 40 pages), sans carte.',
			},
			{
				label: 'Vos propres clés IA',
				detail: 'Reliez directement vos comptes OpenAI, Claude ou Grok.',
			},
			{
				label: 'Serveur privé dédié',
				detail:
					'Vos serveurs de chat et d’indexation avec détection auto des modèles.',
			},
		],
		form: {
			nameLabel: 'Nom complet',
			namePlaceholder: 'Camille Laurent',
			emailLabel: 'E-mail professionnel',
			emailPlaceholder: 'camille@entreprise.fr',
			companyLabel: 'Entreprise',
			companyPlaceholder: 'Helios Operations SAS',
			roleLabel: 'Fonction',
			rolePlaceholder: 'Fondatrice / Directrice Générale',
			phoneLabel: 'Téléphone (Optionnel)',
			phonePlaceholder: '+33 1 42 68 55 00',
			teamSizeLabel: 'Taille de l’équipe',
			teamSizePlaceholder: 'Sélectionner la taille',
			teamSizeOptions: [
				{ value: '1-10', label: '1–10 utilisateurs' },
				{ value: '11-50', label: '11–50 utilisateurs' },
				{ value: '51-250', label: '51–250 utilisateurs' },
				{ value: '251-1000', label: '251–1 000 utilisateurs' },
				{ value: '1000+', label: '1 000+ utilisateurs' },
			],
			deploymentLabel: 'Votre besoin principal',
			deploymentOptions: [
				{ value: 'cloud_byok', label: 'Keystone avec nos clés IA' },
				{ value: 'private_mlx', label: 'Keystone sur serveur privé' },
				{ value: 'managed_sandbox', label: 'Essai guidé de Keystone' },
				{
					value: 'enterprise_evaluation',
					label: 'Projet logiciel ou IA sur mesure avec Asynx',
				},
			],
			messageLabel: 'Quel problème souhaitez-vous résoudre ?',
			messagePlaceholder:
				'Décrivez votre équipe, vos documents ou vos objectifs logiciels...',
			submitBtn: 'Réserver un échange fondateur',
			submittingBtn: 'Envoi en cours...',
			privacyNote:
				'Utilisé uniquement pour coordonner votre demande et présentation.',
		},
		validation: {
			nameRequired:
				'Veuillez saisir votre nom complet (au moins 2 caractères).',
			emailInvalid: 'Veuillez saisir une adresse e-mail professionnelle valide.',
			companyRequired: 'Veuillez indiquer le nom de votre entreprise.',
			messageRequired:
				'Veuillez préciser votre besoin en quelques mots (au moins 10 caractères).',
		},
		success: {
			title: 'Demande reçue.',
			description:
				'Merci. Un fondateur d’Asynx examinera votre message et vous répondra sous 4 heures ouvrées.',
			emailNote: 'Confirmation envoyée depuis noreply@asynx.in.',
			sendAnotherBtn: 'Envoyer une autre demande',
			backHomeBtn: 'Retour à Keystone',
		},
		error: {
			generic: 'Envoi impossible pour le moment. Veuillez réessayer.',
			rateLimit: 'Trop de demandes. Veuillez patienter avant de réessayer.',
		},
	},
};
