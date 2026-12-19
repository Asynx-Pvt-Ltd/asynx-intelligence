import type { Dictionary } from './types';

export const deConversion: Pick<
	Dictionary,
	'howItWorks' | 'useCases' | 'faq' | 'auth' | 'contact'
> = {
	howItWorks: {
		title:
			'In drei Schritten vom Abteilungsordner zur Antwort mit Seitenbeleg auf eigenen Keys oder Servern',
		steps: [
			{
				step: '01',
				title: 'Dateien über 12 Formate nach Abteilungen ordnen',
				detail:
					'Laden Sie bis zu 25 MB pro Datei hoch (PDF, Word, Excel, PowerPoint, CSV, Markdown, JSON, YAML, TXT und Logs). Weisen Sie Abteilungen zu und markieren Sie vertrauliche Dateien als Admin-only. Exakte Duplikate werden automatisch übersprungen.',
			},
			{
				step: '02',
				title: 'Sandbox, eigene KI-Schlüssel oder eigenen Server nutzen',
				detail:
					'Starten Sie in der Sandbox, verbinden Sie verschlüsselte OpenAI-, Claude- oder Grok-Schlüssel oder verknüpfen Sie eigene Chat- und Index-Server mit automatischer Modellerkennung. Die Abrechnung bleibt stets auf Ihren Firmennamen.',
			},
			{
				step: '03',
				title: 'Seitenbelege und Denkschritte direkt prüfen',
				detail:
					'Wählen Sie Schnelltext für saubere Dokumente oder Tiefenextraktion für komplexe Tabellen, Excel-Mappen, Folien und gescannte PDFs. Klicken Sie auf jede Quellnummer für den genauen Textauszug und den Prüfpfad.',
			},
		],
	},
	useCases: {
		title:
			'Wie Teams ohne IT-Abteilung Keystone über 12 Dateiformate und 5 Sprachen nutzen',
		headers: {
			workflow: 'Anwendungsfall',
			audience: 'Wer nutzt es',
			outcome: 'Konkretes Ergebnis',
		},
		rows: [
			{
				workflow: 'Lieferantenverträge & Fristen',
				audience: 'Geschäftsführung, Recht, Einkauf',
				outcome:
					'Verlängerungsfristen, Haftungsgrenzen und Kündigungsklauseln mit klickbaren Seitenzahlen und nachvollziehbaren Prüfschritten finden.',
			},
			{
				workflow: 'Vorstandspakete & Ausgaben',
				audience: 'Gründer, Finanzen, COO',
				outcome:
					'Quartalszahlen und Risikohinweise über Excel und PDF abgleichen und mit einem Klick als Markdown-Briefing exportieren.',
			},
			{
				workflow: 'Richtlinien & Admin-Akten',
				audience: 'Betrieb, Personal, Klinik- & Werksleitung',
				outcome:
					'Personal- und Compliance-Akten auf Admins begrenzen, während Teams freigegebene Handbücher mit exakten Seitenbelegen durchsuchen.',
			},
			{
				workflow: 'Handbücher & Standort-Specs',
				audience: 'Hardware- & Industriebetrieb',
				outcome:
					'Wartungspläne, Spezifikationen und Logs über 12 Formate auf Deutsch, Englisch, Arabisch (RTL), Französisch oder Spanisch durchsuchen.',
			},
		],
	},
	faq: {
		title:
			'Häufige Fragen von Geschäftsführern zu Privatservern, KI-Schlüsseln und Dateirechten',
		items: [
			{
				q: 'Was enthält die kostenlose Sandbox?',
				a: 'In der geführten Sandbox richtet Ihr Team einen isolierten Firmen-Workspace ein und testet Keystone mit 25 Chat-Anfragen und 3 Datei-Uploads pro Tag (bis 40 Seiten je PDF, max. 25 MB, 10 Anfragen pro Minute) ohne Kreditkarte.',
			},
			{
				q: 'Trainieren hochgeladene Dateien externe KI-Modelle?',
				a: 'Mit eigenen OpenAI-, Anthropic- oder xAI-Firmenschlüsseln laufen Anfragen über Ihren eigenen API-Vertrag statt über Privatkonten. Mit eigenen Chat- und Index-Servern bleiben Dateien komplett auf Ihrer Infrastruktur. Nutzen Sie in der Sandbox Testdateien.',
			},
			{
				q: 'Können wir eigene Server statt Cloud-KI nutzen?',
				a: 'Ja. Admins können in den Einstellungen mehrere selbstgehostete OpenAI-kompatible Chat-Server sowie einen eigenen Indexierungs-Server verbinden. Keystone erkennt verfügbare Modelle automatisch, prüft URLs vorab und bietet manuelle Eingabe.',
			},
			{
				q: 'Wie trennt Keystone sensible Dateien im Team?',
				a: 'Dokumente liegen entweder in einem Chat oder im Wissensspeicher nach Abteilungen. Admins markieren sensible Dateien als Admin-only für andere Mitglieder, und Nutzer können strikte Quellenbindung auf ausgewählte Ordner aktivieren.',
			},
			{
				q: 'Welche Dateitypen und Sprachen werden unterstützt?',
				a: 'Keystone verarbeitet 12 Formate bis 25 MB (.pdf, .docx, .xlsx, .pptx, .txt, .md, .markdown, .csv, .json, .yml, .yaml, .log) und überspringt Duplikate automatisch. Die Oberfläche läuft auf Englisch, Deutsch, Arabisch (RTL), Französisch und Spanisch.',
			},
			{
				q: 'Kann Asynx Keystone privat für uns betreiben oder anpassen?',
				a: 'Ja. Asynx arbeitet direkt mit Gründern zusammen, um private Instanzen einzurichten, interne Abläufe anzubinden oder Produkt-Builds zu übernehmen. Sie behalten volle Code- und Kontohoheit; Antworten erfolgen in 4 Geschäftsstunden.',
			},
		],
	},
	auth: {
		backLabel: 'Keystone',
		byAsynx: 'von Asynx',
		subtitle: 'Privater Unternehmens-KI-Workspace',
		evaluatingPrompt: 'Geführte Einrichtung für Ihr Team gewünscht?',
		requestDemoCta: 'Gründergespräch buchen',
		complianceLine:
			'12 Dateiformate · Abteilungsrechte · Eigene Keys oder Privatserver',
		previewBadge: 'WORKSPACE-VORSCHAU',
		previews: [
			{
				id: 'chat',
				caption: 'Belegte Antworten aus Ihren Dateien',
				tag: 'Dokumentensuche',
				imageSrc: '/images/showcase/keystone-chat-preview.jpg',
			},
			{
				id: 'models',
				caption: 'OpenAI, Claude, Grok oder Privat',
				tag: 'Modellwahl',
				imageSrc: '/images/showcase/keystone-models-preview.jpg',
			},
			{
				id: 'settings',
				caption: 'Klare Zugriffs- & Datenkontrolle',
				tag: 'Datenschutz',
				imageSrc: '/images/showcase/keystone-settings-preview.jpg',
			},
		],
	},
	contact: {
		eyebrow: 'MIT ASYNX SPRECHEN',
		title: 'Legen Sie wichtige KI und Software in verlässliche Hände.',
		subtitle:
			'Sprechen Sie direkt mit den Asynx-Gründern über den Einsatz von Keystone im Unternehmen oder die volle Verantwortung für Ihre Software-Roadmap.',
		trustTitle: 'Warum Gründer mit Asynx arbeiten',
		trustPoints: [
			{
				title: 'Direkte Umsetzung durch erfahrene Gründer',
				detail:
					'Sie arbeiten direkt mit dem Team, das plant, baut und nach dem Launch verantwortlich bleibt.',
			},
			{
				title: 'Belegte Erfolgsbilanz im Betrieb',
				detail:
					'5.0★ Clutch-Bewertung, 30+ aktive Kundenplattformen und über 100.000 tägliche Datensätze.',
			},
			{
				title: 'Systemübernahme in unter 10 Tagen',
				detail:
					'Bewährt in Gesundheitsbetrieben, Recht, Logistik und vernetzter Industrie.',
			},
			{
				title: 'Antwort in 4 Geschäftsstunden & volle Hoheit',
				detail:
					'Sie behalten alle Code-Rechte und Cloud-Konten auf Ihren eigenen Firmennamen.',
			},
		],
		posturesTitle: 'Betriebsoptionen für Keystone',
		postures: [
			{
				label: 'Geführte Sandbox',
				detail: '25 Tages-Chats & 3 PDF-Uploads (bis 40 Seiten), ohne Karte.',
			},
			{
				label: 'Ihre eigenen KI-Schlüssel',
				detail: 'Verbinden Sie Ihr OpenAI-, Claude- oder Grok-Konto direkt.',
			},
			{
				label: 'Privater Serverbetrieb',
				detail:
					'Eigene Chat- und Index-Server mit automatischer Modellerkennung.',
			},
		],
		form: {
			nameLabel: 'Vollständiger Name',
			namePlaceholder: 'Lukas Weber',
			emailLabel: 'Geschäftliche E-Mail',
			emailPlaceholder: 'lukas@unternehmen.de',
			companyLabel: 'Unternehmen',
			companyPlaceholder: 'Meridian Operations GmbH',
			roleLabel: 'Rolle / Position',
			rolePlaceholder: 'Gründer / Geschäftsführer',
			phoneLabel: 'Telefon (Optional)',
			phonePlaceholder: '+49 30 123456',
			teamSizeLabel: 'Teamgröße',
			teamSizePlaceholder: 'Teamgröße wählen',
			teamSizeOptions: [
				{ value: '1-10', label: '1–10 Nutzer' },
				{ value: '11-50', label: '11–50 Nutzer' },
				{ value: '51-250', label: '51–250 Nutzer' },
				{ value: '251-1000', label: '251–1.000 Nutzer' },
				{ value: '1000+', label: '1.000+ Nutzer' },
			],
			deploymentLabel: 'Was möchten Sie prüfen?',
			deploymentOptions: [
				{ value: 'cloud_byok', label: 'Keystone mit eigenen KI-Schlüsseln' },
				{ value: 'private_mlx', label: 'Keystone auf einem privaten Server' },
				{ value: 'managed_sandbox', label: 'Geführter Keystone-Test' },
				{
					value: 'enterprise_evaluation',
					label: 'Individuelles KI- / Software-Projekt mit Asynx',
				},
			],
			messageLabel: 'Welches Ziel verfolgen Sie?',
			messagePlaceholder:
				'Berichten Sie kurz über Ihr Team, Ihre Dokument-Prozesse oder Ihre Softwareziele...',
			submitBtn: 'Gründergespräch buchen',
			submittingBtn: 'Wird gesendet...',
			privacyNote:
				'Ausschließliche Nutzung zur Koordination Ihrer Anfrage und Demo.',
		},
		validation: {
			nameRequired:
				'Bitte geben Sie Ihren vollständigen Namen an (mind. 2 Zeichen).',
			emailInvalid:
				'Bitte geben Sie eine gültige geschäftliche E-Mail-Adresse an.',
			companyRequired: 'Bitte geben Sie Ihren Unternehmensnamen an.',
			messageRequired:
				'Bitte beschreiben Sie kurz Ihr Anliegen (mind. 10 Zeichen).',
		},
		success: {
			title: 'Anfrage erhalten.',
			description:
				'Vielen Dank. Ein Asynx-Gründer prüft Ihre Nachricht und meldet sich innerhalb von 4 Geschäftsstunden.',
			emailNote: 'Bestätigung versandt über noreply@asynx.in.',
			sendAnotherBtn: 'Weitere Nachricht senden',
			backHomeBtn: 'Zurück zu Keystone',
		},
		error: {
			generic: 'Senden gerade nicht möglich. Bitte versuchen Sie es erneut.',
			rateLimit:
				'Zu viele Anfragen. Bitte warten Sie einen Moment und versuchen Sie es erneut.',
		},
	},
};
