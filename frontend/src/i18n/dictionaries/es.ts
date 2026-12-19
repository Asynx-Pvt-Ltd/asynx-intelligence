import type { Dictionary } from './types';
import { esConversion } from './es.conversion';

export const es: Dictionary = {
	locale: {
		label: 'Español',
		switcherLabel: 'Idioma',
	},
	masthead: {
		brand: 'Keystone',
		byAsynx: '/ Asynx',
		nav: {
			meaning: 'Por qué funciona',
			showcase: 'Cómo funciona',
			liveTrace: 'Casos de uso',
			architecture: 'Seguridad',
			contact: 'Contacto',
		},
		actions: {
			signIn: 'Iniciar sesión',
			startEvaluating: 'Sandbox gratis 25 chats',
		},
		aria: {
			scrollTop: 'Volver arriba en Keystone',
			primaryNav: 'Navegación principal',
		},
	},
	hero: {
		eyebrow: 'IA aislada por área para equipos no técnicos de 11 a 250 personas',
		headline:
			'Respuestas citadas por página en 12 formatos de archivo, con tus claves de OpenAI, Claude o Grok o tu propio servidor.',
		subheadline:
			'Pensado para equipos de 11 a 250 personas sin equipo interno de seguridad. Organiza contratos, hojas de cálculo y manuales por departamento, verifica cada dato con página exacta y pasos de comprobación, y cambia libremente entre tus claves de IA o servidores propios. Con respaldo directo de Asynx.',
		primaryCta: 'Sandbox gratis 25 chats',
		ctaMicrocopy:
			'Incluye 25 chats y 3 subidas al día (hasta 40 páginas por PDF). Sin tarjeta de crédito.',
		secondaryCta: 'Ver ejemplo en vivo',
		contactCta: 'Agendar llamada con fundador',
		invariantsLine:
			'Creado por Asynx (5.0★ Clutch · 30+ plataformas operadas) · Respuesta en 4 horas hábiles',
		complianceChips: [
			'12 formatos',
			'Carpetas solo Admins',
			'Tus claves o servidor',
			'Citas clicables',
		],
	},
	archInstrument: {
		leftSpanLabel: 'MODELOS IA',
		rightSpanLabel: 'GARANTÍAS INTERNAS',
		apexLoadLabel: 'CENTRO DE CONTROL',
		clickHint: 'Selecciona cualquier bloque para ver cómo protege tu empresa',
		ariaLabel:
			'Diagrama que muestra cómo Keystone conecta modelos de IA con garantías de privacidad empresarial',
		stones: {
			'left-1': {
				shortLabel: 'OpenAI',
				title: 'Modelos OpenAI',
				marginalia: 'Usa modelos OpenAI autorizados bajo tu cuenta empresarial.',
			},
			'left-2': {
				shortLabel: 'Claude',
				title: 'Anthropic Claude',
				marginalia:
					'Análisis profundo de documentos con pasos de verificación claros.',
			},
			'left-3': {
				shortLabel: 'Grok',
				title: 'xAI Grok',
				marginalia: 'Respuestas rápidas gestionadas en el mismo entorno seguro.',
			},
			'left-4': {
				shortLabel: 'Servidor Privado',
				title: 'Tu propio servidor privado',
				marginalia:
					'Conecta varios servidores de chat e indexación con detección automática de modelos.',
			},
			apex: {
				shortLabel: 'KEYSTONE',
				title: 'Capa de control Keystone',
				marginalia:
					'Mantiene modelos, archivos y permisos por área bajo un solo techo.',
			},
			'right-1': {
				shortLabel: 'Archivos aislados',
				title: 'Conocimiento exclusivo',
				marginalia:
					'Tus documentos permanecen aislados y nunca se mezclan entre clientes.',
			},
			'right-2': {
				shortLabel: '12 formatos',
				title: 'Tablas y escaneos',
				marginalia:
					'Lee contratos densos, hojas de cálculo, presentaciones y PDFs escaneados.',
			},
			'right-3': {
				shortLabel: 'Tus claves API',
				title: 'Claves cifradas',
				marginalia: 'Tus claves de OpenAI, Claude y Grok quedan cifradas en reposo.',
			},
			'right-4': {
				shortLabel: 'Accesos de equipo',
				title: 'Reglas Admins y Áreas',
				marginalia:
					'Oculta carpetas de RRHH, finanzas o dirección tras permisos de administrador.',
			},
		},
	},
	showcase: {
		eyebrow: 'DENTRO DE KEYSTONE',
		headline: 'Hecho para operaciones reales, no para demos técnicas.',
		subheadline:
			'Explora el entorno real. Cada vista muestra citas por página, filtros por área y controles de claves o servidor.',
		custodyStrip: '12 formatos · Aislamiento por área · Citas por página',
		postureBar: [
			'Sandbox guiado 25 chats',
			'Tus propias claves IA',
			'Servidor privado propio',
		],
		tabs: [
			{
				id: 'chat',
				label: 'Informes con respaldo documental',
				badge: 'Citas por página',
				caption:
					'Sube contratos, reportes o manuales y obtén respuestas con página exacta.',
				imageSrc: '/images/showcase/keystone-chat-preview.jpg',
			},
			{
				id: 'models',
				label: 'Tus claves o servidor privado',
				badge: 'Modelos flexibles',
				caption:
					'Cambia entre OpenAI, Claude, Grok o servidores propios con detección automática.',
				imageSrc: '/images/showcase/keystone-models-preview.jpg',
			},
			{
				id: 'settings',
				label: 'Control de equipo y datos',
				badge: 'Control admin',
				caption:
					'Administra carpetas solo Admins, claves de IA y límites por empresa.',
				imageSrc: '/images/showcase/keystone-settings-preview.jpg',
			},
		],
		contactPrompt: '¿Evalúas Keystone o flujos de IA a medida para tu equipo?',
		contactLink: 'Agendar llamada con fundador',
	},
	meaning: {
		eyebrow: '01 / POR QUÉ FUNCIONA',
		headline:
			'Por qué los equipos de 11 a 250 personas superan las pestañas personales y los SaaS cerrados',
		word: 'key·stone',
		phonetic: '/clave del arco/',
		partOfSpeech: 'sustantivo · Arquitectura',
		definition:
			'Los equipos suelen empezar pegando un PDF en una cuenta personal de IA. El riesgo empieza cuando empleados sin equipo de seguridad suben contratos con proveedores o datos de clientes a cuentas que dirección no controla.',
		simLabel: 'Prueba de estabilidad',
		simulateBtn: 'Quitar Keystone',
		restoreBtn: 'Restaurar Keystone',
		archAria: 'Diagrama de estabilidad con y sin Keystone',
		keystoneLabel: 'KEYSTONE',
		statusFailure: 'CUENTAS PERSONALES · ARCHIVOS Y ACCESOS EXPUESTOS',
		statusLocked: 'ASEGURADO · ARCHIVOS Y PERMISOS AISLADOS',
		specs: [
			'Los archivos quedan bajo las reglas de tu empresa y departamento',
			'Cada respuesta cita la página exacta y los pasos de verificación',
			'Cambia libremente entre claves cloud y servidores privados',
			'Cuentas y facturación permanecen siempre a nombre de tu empresa',
		],
		invariants: [
			{ key: 'Permisos por área', value: 'Todos o solo Administradores' },
			{ key: 'Formatos', value: '12 formatos hasta 25 MB' },
			{ key: 'Prueba gratuita', value: '25 chats y 3 PDFs/día (máx 40 p.)' },
			{ key: 'Alojamiento IA', value: 'OpenAI, Claude, Grok o Servidor' },
			{ key: 'Respuesta Asynx', value: 'En 4 horas hábiles' },
		],
		failures: [
			{
				id: 'shadow',
				label: 'Cuentas personales',
				note: 'Contratos y cifras salen de supervisión en accesos individuales.',
			},
			{
				id: 'unscoped',
				label: 'Carpetas abiertas',
				note: 'Documentos de RRHH, legal o dirección quedan expuestos sin reglas Admins.',
			},
			{
				id: 'keys',
				label: 'Respuestas sin página',
				note: 'Resúmenes sin citas obligan a releer contratos completos de 40 páginas.',
			},
			{
				id: 'opaque',
				label: 'Facturación bloqueada',
				note: 'Otros SaaS recargan tarifas de uso e impiden mover datos a tu servidor.',
			},
		],
	},
	liveExecution: {
		eyebrow: '03 / ENTORNO EN VIVO',
		headline:
			'Inspecciona citas por página, bloqueos por área y cambio de modelo antes de registrarte',
		subheadline:
			'Prueba el entorno interactivo abajo. Cada ejemplo muestra citas clicables, pasos de comprobación, filtros por área y selección de claves o servidor.',
		sampleDemoLabel: 'Demo sobre entorno ejemplo',
		tablistAria: 'Elegir opción de alojamiento',
		pdfParserLabel: 'Modo de lectura:',
		parserModes: {
			quality: 'Tablas completas',
			speed: 'Texto rápido',
		},
		replayBtn: 'Repetir',
		postures: [
			{
				id: 'sandbox',
				label: 'Sandbox guiado',
				subtitle: 'Prueba directa · 25 chats y 3 PDFs/día (hasta 40 p. por PDF)',
				gatewayLabel: 'Entorno Sandbox',
				credentialStep: 'Cupo de 25 chats y 3 PDFs comprobado',
				endpointNote: 'Modelo estándar de evaluación',
			},
			{
				id: 'byok',
				label: 'Tus claves IA',
				subtitle: 'Conecta OpenAI, Claude o Grok · Cifrado en reposo',
				gatewayLabel: 'Enrutado con tu clave empresarial',
				credentialStep: 'Clave cifrada desbloqueada',
				endpointNote: 'OpenAI · Anthropic · xAI',
			},
			{
				id: 'private',
				label: 'Servidor privado',
				subtitle: 'Tus servidores chat e indexación · Detección automática',
				gatewayLabel: 'Tu servidor propio',
				credentialStep: 'Modelos del servidor detectados',
				endpointNote: 'Chat privado + Índice privado',
			},
		],
		scenarios: [
			{
				id: 'brief',
				label: 'Resumen Directivo',
				prompt:
					'Resume riesgos operativos y presupuesto del paquete trimestral de directorio.',
				documentName: 'Q3_Board_Operations_Packet.pdf',
				retrievedSummary: 'Búsqueda limitada al archivo ejemplo',
				chunks: [
					{
						ref: 'Página 14 · Sec 4.2',
						excerpt:
							'Operaciones regionales requiere capacidad dedicada antes del cuarto trimestre.',
					},
					{
						ref: 'Página 19 · Sec 5.1',
						excerpt:
							'El aislamiento exclusivo por empresa es obligatorio para cuentas UE y Reino Unido.',
					},
				],
				reasoningSteps: [
					'Usuario confirmado dentro del entorno ejemplo',
					'Notas de gasto contrastadas con el registro de riesgos',
				],
				outputHeadline: 'Resumen: Operaciones y Presupuesto',
				outputBullets: [
					'Ampliar capacidad en Q4 es la prioridad principal de inversión [Página 14].',
					'El almacenamiento aislado cumple revisiones de clientes UE/UK [Página 19].',
				],
			},
			{
				id: 'contract',
				label: 'Riesgos de Contrato',
				prompt:
					'Marca renovaciones a 90 días y cláusulas de respaldo en Sample_Vendor_MSA.pdf.',
				documentName: 'Sample_Vendor_MSA.pdf',
				retrievedSummary: 'Cláusulas, tablas y anexos revisados',
				chunks: [
					{
						ref: 'Página 7 · Sec 9.4',
						excerpt:
							'Renovación automática por 24 meses salvo preaviso escrito con 90 días.',
					},
					{
						ref: 'Página 11 · Anexo B',
						excerpt:
							'El proveedor puede guardar copias fuera del EEE durante interrupciones.',
					},
				],
				reasoningSteps: [
					'Fechas de vigencia y anexos legales revisados',
					'Preaviso de 90 días y almacenamiento de respaldo marcados',
				],
				outputHeadline: 'Revisión Contractual: Dos Alertas Clave',
				outputBullets: [
					'Permanencia de 24 meses sin aviso escrito 90 días antes [Página 7].',
					'Cláusula de respaldo permite guardar copias fuera de UE/UK [Página 11].',
				],
			},
			{
				id: 'audit',
				label: 'Control de Acceso',
				prompt:
					'Muestra qué archivos ven Finanzas y personal general en el archivo ejemplo.',
				documentName: 'Politica_Accesos_v4.pdf',
				retrievedSummary: 'Reglas Admins vs Todos verificadas',
				chunks: [
					{
						ref: 'Página 3 · Sec 2.1',
						excerpt:
							'El equipo ve guías comunes mientras Finanzas y Dirección son solo Admins.',
					},
					{
						ref: 'Página 8 · Sec 3.3',
						excerpt:
							'El modo estricto limita cada respuesta solo a la carpeta elegida.',
					},
				],
				reasoningSteps: [
					'Rol activo y etiquetas Admins verificados',
					'Fidelidad estricta aplicada al área seleccionada',
				],
				outputHeadline: 'Revisión de Accesos: Límites Activos',
				outputBullets: [
					'Las carpetas solo Admins bloquean búsquedas sin permiso [Página 3].',
					'La fidelidad estricta limita respuestas a los archivos elegidos [Página 8].',
				],
			},
		],
		col1Title: '01 · Verificación de rol y clave',
		col2Title: '02 · Búsqueda por departamento',
		col3Title: '03 · Verificación y Respuesta Citada',
		statusActive: 'VERIFICADO',
		statusQueued: 'EN ESPERA',
		statusScoped: 'SOLO TU EMPRESA',
		statusIndexing: 'BUSCANDO',
		statusComplete: 'COMPLETO',
		statusDeliberating: 'REVISANDO',
		clerkVerified: 'Acceso de empresa verificado',
		bffVerify: 'Rol y departamento comprobados',
		signedVia: 'Límite de empresa activo',
		sourceLabel: 'Archivo:',
		parserLabel: 'Modo:',
		tablesLayout: 'Tablas y diseño',
		rapidChunks: 'Texto rápido',
		namespaceLabel: 'Ámbito:',
		reasoningTraceLabel: 'Cómo se comprobó',
		bottomIsolationNote: 'Tus archivos nunca salen de tu empresa',
		runWorkspaceCta: 'Sandbox gratis 25 chats',
	},
	architecture: {
		eyebrow: '05 / SEGURIDAD Y PROPIEDAD',
		headline:
			'Aislamiento por empresa, claves cifradas o servidores propios y respuesta Asynx en 4 horas',
		invariantPrefix: 'GARANTÍA',
		plateLabel: 'Control',
		inspectAriaPrefix: 'Inspeccionar',
		chapters: [
			{
				id: 'routing',
				index: '01',
				title: 'Enrutado estricto sin desvíos ocultos',
				summary:
					'Los proveedores sin probar siguen desactivados. Al elegir tus claves o tu servidor privado, las consultas nunca vuelven en silencio a modelos compartidos.',
				invariant: 'Cero desvíos ocultos',
			},
			{
				id: 'isolation',
				index: '02',
				title: 'Permisos de empresa y área validados en cada consulta',
				summary:
					'El servidor valida tu empresa y tu rol antes de leer archivos. Los miembros no ven carpetas solo Admins ni consultan fuera de su organización.',
				invariant: 'Aislamiento Admins y Áreas',
			},
			{
				id: 'documents',
				index: '03',
				title: 'Claves cifradas sin exposición en navegador',
				summary:
					'Tus tokens de OpenAI, Claude, Grok y servidor privado se cifran en reposo y jamás regresan en texto claro al navegador tras guardarlos.',
				invariant: 'Cero claves en texto claro',
			},
			{
				id: 'reasoning',
				index: '04',
				title: 'Propiedad directa de Asynx y control total de cuentas',
				summary:
					'Creado por Asynx, cuyas plataformas operan más de 30 cuentas empresariales y 100.000+ registros diarios (5.0★ Clutch). Tus cuentas siguen a tu nombre con respuesta en 4 horas hábiles.',
				invariant: 'SLA fundador 4 horas',
			},
		],
	},
	footer: {
		eyebrow: '07 / EMPEZAR',
		headline:
			'Prueba la búsqueda citada por página en nuestro sandbox o en tus claves y servidores',
		subheadline:
			'Abre un espacio gratuito en el Sandbox Guiado ahora mismo o habla directo con un fundador de Asynx sobre servidor privado.',
		primaryCta: 'Sandbox gratis 25 chats',
		secondaryCta: 'Iniciar sesión',
		contactCta: 'Agendar llamada con fundador',
		tagline: 'IA privada empresarial creada por Asynx.',
		copyrightSuffix: 'Asynx',
		colArchitecture: 'Secciones',
		colAccess: 'Empezar',
		colInvariants: 'Garantías incluidas',
		createWorkspace: 'Sandbox gratis 25 chats',
		contactSales: 'Agendar llamada con fundador',
		systemInvariants:
			'Sandbox diario gratis · Cambia libremente entre claves OpenAI/Claude/Grok y servidores propios · Respuesta Asynx en 4 horas hábiles',
	},
	...esConversion,
};
