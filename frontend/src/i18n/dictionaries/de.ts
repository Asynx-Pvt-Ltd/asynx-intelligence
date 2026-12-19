import type { Dictionary } from './types';
import { deConversion } from './de.conversion';

export const de: Dictionary = {
	locale: {
		label: 'Deutsch',
		switcherLabel: 'Sprache',
	},
	masthead: {
		brand: 'Keystone',
		byAsynx: '/ Asynx',
		nav: {
			meaning: 'Warum es funktioniert',
			showcase: 'Ablauf',
			liveTrace: 'Anwendungsfälle',
			architecture: 'Sicherheit',
			contact: 'Kontakt',
		},
		actions: {
			signIn: 'Anmelden',
			startEvaluating: '25-Chat-Sandbox starten',
		},
		aria: {
			scrollTop: 'Zum Seitenanfang von Keystone scrollen',
			primaryNav: 'Hauptnavigation',
		},
	},
	hero: {
		eyebrow: 'Abteilungsgetrennte KI für Teams von 11–250 Personen',
		headline:
			'Antworten mit Seitenbelegen über 12 Dateiformate, mit eigenen OpenAI-, Claude- oder Grok-Schlüsseln oder eigenem Server.',
		subheadline:
			'Gebaut für Teams ohne eigene IT-Abteilung. Ordnen Sie Verträge, Kalkulationen und Handbücher nach Abteilungen, prüfen Sie jede Aussage über klickbare Seitenzahlen und Denkschritte und wechseln Sie frei zwischen eigenen KI-Schlüsseln und privaten Servern. Direkt betreut durch Asynx-Ingenieure.',
		primaryCta: '25-Chat-Sandbox starten',
		ctaMicrocopy:
			'Enthält 25 kostenlose Chats und 3 Datei-Uploads pro Tag (bis 40 Seiten je PDF). Keine Kreditkarte nötig.',
		secondaryCta: 'Live-Beispiel prüfen',
		contactCta: 'Gründergespräch buchen',
		invariantsLine:
			'Entwickelt von Asynx (5.0★ Clutch · 30+ betriebene Kundensysteme) · Rückmeldung in 4 Geschäftsstunden',
		complianceChips: [
			'12 Dateiformate',
			'Admin-Ordner',
			'Eigene Keys oder Server',
			'Klickbare Seitenbelege',
		],
	},
	archInstrument: {
		leftSpanLabel: 'KI-MODELLE',
		rightSpanLabel: 'SCHUTZMECHANISMEN',
		apexLoadLabel: 'KONTROLLZENTRUM',
		clickHint: 'Wählen Sie einen Baustein, um die Schutzfunktion zu prüfen',
		ariaLabel:
			'Diagramm zur Verbindung von KI-Modellen mit Unternehmensschutz in Keystone',
		stones: {
			'left-1': {
				shortLabel: 'OpenAI',
				title: 'OpenAI-Modelle',
				marginalia:
					'Nutzen Sie freigegebene OpenAI-Modelle über Ihr Firmenkonto.',
			},
			'left-2': {
				shortLabel: 'Claude',
				title: 'Anthropic Claude',
				marginalia:
					'Gründliche Dokumentanalyse mit nachvollziehbaren Prüfschritten.',
			},
			'left-3': {
				shortLabel: 'Grok',
				title: 'xAI Grok',
				marginalia: 'Schnelle Antworten im selben geschützten Workspace.',
			},
			'left-4': {
				shortLabel: 'Privater Server',
				title: 'Ihr eigener Server',
				marginalia:
					'Verbinden Sie eigene Chat- und Index-Server mit automatischer Modellerkennung.',
			},
			apex: {
				shortLabel: 'KEYSTONE',
				title: 'Keystone-Kontrollschicht',
				marginalia:
					'Hält Modelle, Firmendaten und Abteilungsrechte unter einem Dach.',
			},
			'right-1': {
				shortLabel: 'Getrennte Daten',
				title: 'Reines Firmenwissen',
				marginalia:
					'Dokumente bleiben strikt in Ihrer Organisation und mischen sich nie.',
			},
			'right-2': {
				shortLabel: '12 Formate',
				title: 'Tabellen & Scans',
				marginalia:
					'Liest Verträge, Kalkulationen, Folien und gescannte PDFs präzise.',
			},
			'right-3': {
				shortLabel: 'Eigene Schlüssel',
				title: 'Verschlüsselte API-Schlüssel',
				marginalia:
					'Ihre OpenAI-, Claude- und Grok-Schlüssel bleiben ruhend verschlüsselt.',
			},
			'right-4': {
				shortLabel: 'Teamrechte',
				title: 'Admin- & Abteilungsregeln',
				marginalia:
					'Schützen Sie vertrauliche Personal-, Rechts- und Vorstandsordner vor unbefugter Einsicht.',
			},
		},
	},
	showcase: {
		eyebrow: 'EINBLICK IN KEYSTONE',
		headline: 'Gebaut für echten Betrieb statt Technik-Demos.',
		subheadline:
			'Testen Sie die Oberfläche vorab. Jede Ansicht zeigt klickbare Seitenbelege, Abteilungsfilter sowie Schlüssel- und Server-Steuerung in Keystone.',
		custodyStrip: '12 Dateiformate · Abteilungstrennung · Seitenbelege',
		postureBar: [
			'Geführte 25-Chat-Sandbox',
			'Ihre eigenen KI-Schlüssel',
			'Eigener Privater Server',
		],
		tabs: [
			{
				id: 'chat',
				label: 'Belegte Dokument-Briefings',
				badge: 'Seitenbelege',
				caption:
					'Laden Sie Verträge, Berichte oder Handbücher hoch und erhalten Sie Antworten mit genauer Seite.',
				imageSrc: '/images/showcase/keystone-chat-preview.jpg',
			},
			{
				id: 'models',
				label: 'Eigene Keys oder Server',
				badge: 'Flexible Modelle',
				caption:
					'Wechseln Sie zwischen OpenAI, Claude, Grok oder eigenen Servern mit Modellerkennung.',
				imageSrc: '/images/showcase/keystone-models-preview.jpg',
			},
			{
				id: 'settings',
				label: 'Team- & Datenkontrolle',
				badge: 'Admin-Steuerung',
				caption:
					'Steuern Sie Admin-Ordner, KI-Schlüssel und klare Firmengrenzen.',
				imageSrc: '/images/showcase/keystone-settings-preview.jpg',
			},
		],
		contactPrompt: 'Sie prüfen Keystone oder eigene KI-Workflows für Ihr Team?',
		contactLink: 'Gründergespräch buchen',
	},
	meaning: {
		eyebrow: '01 / WARUM ES FUNKTIONIERT',
		headline:
			'Warum Teams von 11–250 Personen aus privaten KI-Tabs und starren SaaS-Tools herauswachsen',
		word: 'Key·stone',
		phonetic: '/ˈkiːstəʊn/',
		partOfSpeech: 'Schlussstein · Architektur',
		definition:
			'Teams starten oft damit, ein PDF im Browser in ein privates KI-Konto zu kopieren. Das Risiko entsteht, sobald Mitarbeitende ohne interne Sicherheitsabteilung Lieferantenverträge oder Finanzberichte in unkontrollierte Konten einfügen.',
		simLabel: 'Stabilitätsprüfung',
		simulateBtn: 'Keystone entfernen',
		restoreBtn: 'Keystone einsetzen',
		archAria: 'Diagramm zur Stabilität mit und ohne Keystone',
		keystoneLabel: 'KEYSTONE',
		statusFailure: 'PRIVATE TABS · DATEIEN & ZUGRIFF UNKONTROLLIERT',
		statusLocked: 'VERANKERT · DATEIEN & RECHTE GETRENNT',
		specs: [
			'Dateien bleiben strikt in Ihrer Firma und Ihren Abteilungen',
			'Antworten nennen exakte Seiten und Prüfschritte',
			'Jederzeit zwischen KI-Schlüsseln und privaten Servern wechseln',
			'Konten und Abrechnung bleiben auf Ihren Firmennamen',
		],
		invariants: [
			{ key: 'Abteilungen', value: 'Alle Mitglieder oder nur Admins' },
			{ key: 'Dateiformate', value: '12 Formate bis 25 MB' },
			{ key: 'Kostenlose Teststufe', value: '25 Chats & 3 PDFs/Tag (max. 40 S.)' },
			{ key: 'Modellbetrieb', value: 'OpenAI, Claude, Grok oder Privatserver' },
			{ key: 'Asynx-Reaktion', value: 'Antwort in 4 Geschäftsstunden' },
		],
		failures: [
			{
				id: 'shadow',
				label: 'Private KI-Logins',
				note: 'Vertrauliche Verträge und Finanzdaten verlassen die Firmenaufsicht über Einzelkonten.',
			},
			{
				id: 'unscoped',
				label: 'Offene Sammelordner',
				note: 'Personal-, Rechts- und Führungsdaten liegen ungeschützt vor allen Mitarbeitenden.',
			},
			{
				id: 'keys',
				label: 'Antworten ohne Seitenzahl',
				note: 'Glatte Zusammenfassungen zwingen Führungskräfte, ganze 40-Seiten-Verträge nachzulesen.',
			},
			{
				id: 'opaque',
				label: 'Gebundene SaaS-Abrechnung',
				note: 'Paketanbieter schlagen Nutzungsgebühren auf und blockieren eigene Server.',
			},
		],
	},
	liveExecution: {
		eyebrow: '03 / LIVE-WORKSPACE',
		headline:
			'Prüfen Sie Seitenbelege, Abteilungssperren und Modellwechsel vor der Anmeldung',
		subheadline:
			'Testen Sie das Beispiel unten. Jede Anfrage zeigt klickbare Seitenbelege, Prüfschritte, Admin-Filter und Schlüssel- oder Server-Steuerung.',
		sampleDemoLabel: 'Beispiel-Workspace-Demo',
		tablistAria: 'Betriebsart wählen',
		pdfParserLabel: 'Lesemodus:',
		parserModes: {
			quality: 'Tiefe Tabellen',
			speed: 'Schnelltext',
		},
		replayBtn: 'Neu abspielen',
		postures: [
			{
				id: 'sandbox',
				label: 'Geführte Sandbox',
				subtitle: 'Sofort testen · 25 Chats und 3 PDFs/Tag (bis 40 Seiten je PDF)',
				gatewayLabel: 'Sandbox-Testumgebung',
				credentialStep: '25 Tages-Chats & 3 PDFs geprüft',
				endpointNote: 'Standard-Testmodell',
			},
			{
				id: 'byok',
				label: 'Ihre KI-Schlüssel',
				subtitle: 'OpenAI-, Claude- oder Grok-Schlüssel · Verschlüsselt gespeichert',
				gatewayLabel: 'Über Ihren Firmenschlüssel geleitet',
				credentialStep: 'Firmenschlüssel sicher entschlüsselt',
				endpointNote: 'OpenAI · Anthropic · xAI',
			},
			{
				id: 'private',
				label: 'Privater Server',
				subtitle: 'Eigene Chat- & Index-Server · Automatische Modellerkennung',
				gatewayLabel: 'Ihr eigener Server',
				credentialStep: 'Modelle automatisch erkannt',
				endpointNote: 'Privater Chat + Privater Index',
			},
		],
		scenarios: [
			{
				id: 'brief',
				label: 'Vorstands-Briefing',
				prompt:
					'Fasse operative Risiken und Budgetzusagen aus dem Q3-Board-Paket zusammen.',
				documentName: 'Q3_Board_Operations_Packet.pdf',
				retrievedSummary: 'Nur im Beispiel-Firmenspeicher gesucht',
				chunks: [
					{
						ref: 'Seite 14 · Abs. 4.2',
						excerpt:
							'Regionale Teams benötigen eigene Kapazitäten vor dem Q4-Kundenstart.',
					},
					{
						ref: 'Seite 19 · Abs. 5.1',
						excerpt:
							'Strikte Einzelfirmen-Datentrennung bleibt für DACH- und UK-Kunden Pflicht.',
					},
				],
				reasoningSteps: [
					'Zugehörigkeit zum Beispiel-Workspace bestätigt',
					'Q3-Ausgaben mit dem Risikobericht abgeglichen',
				],
				outputHeadline: 'Zusammenfassung: Betrieb & Budget',
				outputBullets: [
					'Kapazitätsausbau für Q4 hat höchste Budgetpriorität [Seite 14].',
					'Getrennte Speicherung unterstützt EU- und UK-Kundenprüfungen [Seite 19].',
				],
			},
			{
				id: 'contract',
				label: 'Vertragsprüfung',
				prompt:
					'Markiere 90-Tage-Kündigungsfristen und Backup-Klauseln in Sample_Vendor_MSA.pdf.',
				documentName: 'Sample_Vendor_MSA.pdf',
				retrievedSummary: 'Klauseln, Tabellen und Anlagen geprüft',
				chunks: [
					{
						ref: 'Seite 7 · Abs. 9.4',
						excerpt:
							'Verlängert sich automatisch um 24 Monate ohne Kündigung 90 Tage vorab.',
					},
					{
						ref: 'Seite 11 · Anlage B',
						excerpt:
							'Anbieter darf Backups bei Ausfällen außerhalb des EWR sichern.',
					},
				],
				reasoningSteps: [
					'Laufzeiten und Anlagen durchgesehen',
					'90-Tage-Frist und Backup-Speicherort markiert',
				],
				outputHeadline: 'Vertragsprüfung: Zwei wichtige Punkte',
				outputBullets: [
					'24-Monats-Bindung erfordert schriftliche Kündigung 90 Tage vorab [Seite 7].',
					'Notfall-Backups erlauben Speicherung außerhalb von UK/EU [Seite 11].',
				],
			},
			{
				id: 'audit',
				label: 'Zugriffsprüfung',
				prompt:
					'Zeige, welche Dateien Finanzen und allgemeine Teams im Beispiel-Vault sehen.',
				documentName: 'Zugriffsrichtlinie_v4.pdf',
				retrievedSummary: 'Admin-only vs. Alle Mitglieder geprüft',
				chunks: [
					{
						ref: 'Seite 3 · Abs. 2.1',
						excerpt:
							'Mitarbeitende sehen Handbücher, während Finanz- und Vorstandsdaten Admin-only bleiben.',
					},
					{
						ref: 'Seite 8 · Abs. 3.3',
						excerpt:
							'Strikte Quellenbindung begrenzt Antworten fest auf den gewählten Ordner.',
					},
				],
				reasoningSteps: [
					'Aktive Benutzerrolle und Admin-only-Regeln geprüft',
					'Strikte Quellenbindung auf gewählte Abteilung angewendet',
				],
				outputHeadline: 'Zugriffsprüfung: Abteilungsgrenzen aktiv',
				outputBullets: [
					'Admin-only-Ordner sperren unbefugte Suchen automatisch [Seite 3].',
					'Strikte Quellenbindung begrenzt Antworten auf ausgewählte Dateien [Seite 8].',
				],
			},
		],
		col1Title: '01 · Rollen- & Schlüsselprüfung',
		col2Title: '02 · Abteilungs-Dokumentensuche',
		col3Title: '03 · Prüfschritte & Belegte Antwort',
		statusActive: 'BESTÄTIGT',
		statusQueued: 'WARTET',
		statusScoped: 'FIRMA GESPERRT',
		statusIndexing: 'SUCHT',
		statusComplete: 'FERTIG',
		statusDeliberating: 'PRÜFT',
		clerkVerified: 'Firmen-Login bestätigt',
		bffVerify: 'Rolle & Abteilung geprüft',
		signedVia: 'Firmengrenze aktiv',
		sourceLabel: 'Datei:',
		parserLabel: 'Modus:',
		tablesLayout: 'Tabellen & Layout',
		rapidChunks: 'Schnelltext',
		namespaceLabel: 'Bereich:',
		reasoningTraceLabel: 'Prüfpfad',
		bottomIsolationNote: 'Dateien bleiben strikt in Ihrer Firma',
		runWorkspaceCta: '25-Chat-Sandbox starten',
	},
	architecture: {
		eyebrow: '05 / SICHERHEIT & EIGENTUM',
		headline:
			'Firmentrennung, verschlüsselte KI-Schlüssel oder Privatserver und 4-Stunden-Reaktion von Asynx',
		invariantPrefix: 'GARANTIE',
		plateLabel: 'Schutz',
		inspectAriaPrefix: 'Prüfen',
		chapters: [
			{
				id: 'routing',
				index: '01',
				title: 'Kein stilles Ausweichen',
				summary:
					'Nicht geprüfte Anbieter bleiben gesperrt bis der Verbindungstest besteht. Bei eigenen Keys oder Privatservern wechselt der Datenverkehr nie heimlich auf geteilte Testmodelle.',
				invariant: 'Kein stilles Fallback',
			},
			{
				id: 'isolation',
				index: '02',
				title: 'Firmen- & Abteilungsrechte bei jeder Anfrage',
				summary:
					'Jede Anfrage prüft Organisation und Rolle serverseitig. Mitarbeitende sehen keine Admin-only-Ordner und können nicht über Firmengrenzen suchen.',
				invariant: 'Admin-only & Abteilungstrennung',
			},
			{
				id: 'documents',
				index: '03',
				title: 'Verschlüsselte Schlüssel ohne Klartext im Browser',
				summary:
					'OpenAI-, Claude-, Grok- und Privatserver-Tokens werden verschlüsselt gespeichert und nach dem Speichern nie im Klartext an den Browser gesendet.',
				invariant: 'Keine Klartext-Keys im Frontend',
			},
			{
				id: 'reasoning',
				index: '04',
				title: 'Direkte Asynx-Betreuung & volle Kontohoheit',
				summary:
					'Entwickelt von Asynx, einem erfahrenen Technikteam mit über 30 betriebenen Firmenplattformen und mehr als 100.000 täglichen Datensätzen (5.0★ Clutch). Konten laufen auf Ihren Firmennamen, Antworten kommen in 4 Geschäftsstunden.',
				invariant: '4-Stunden-SLA der Gründer',
			},
		],
	},
	footer: {
		eyebrow: '07 / NÄCHSTER SCHRITT',
		headline:
			'Testen Sie Dokumentensuche mit Seitenbelegen in der Sandbox oder auf eigenen Keys und Servern',
		subheadline:
			'Starten Sie direkt in der kostenlosen Sandbox oder sprechen Sie mit einem Asynx-Gründer über private Server und Abteilungs-Workflows.',
		primaryCta: '25-Chat-Sandbox starten',
		secondaryCta: 'Anmelden',
		contactCta: 'Gründergespräch buchen',
		tagline: 'Private Unternehmens-KI von Asynx.',
		copyrightSuffix: 'Asynx',
		colArchitecture: 'Bereiche',
		colAccess: 'Starten',
		colInvariants: 'Enthaltene Zusagen',
		createWorkspace: '25-Chat-Sandbox starten',
		contactSales: 'Gründergespräch buchen',
		systemInvariants:
			'Kostenlose Tages-Sandbox · Jederzeit zwischen OpenAI/Claude/Grok-Keys und Privatserver wechseln · Rückmeldung in 4 Geschäftsstunden',
	},
	...deConversion,
};
