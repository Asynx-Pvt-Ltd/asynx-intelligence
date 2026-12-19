import type { Dictionary } from './types';

export const esConversion: Pick<
	Dictionary,
	'howItWorks' | 'useCases' | 'faq' | 'auth' | 'contact'
> = {
	howItWorks: {
		title:
			'Tres pasos de carpetas por departamento a respuestas citadas en tus claves o servidor',
		steps: [
			{
				step: '01',
				title: 'Organiza archivos en 12 formatos por área',
				detail:
					'Sube hasta 25 MB por archivo en PDF, Word, Excel, PowerPoint, CSV, Markdown, JSON, YAML, TXT y logs. Asigna carpetas por departamento y marca archivos sensibles solo Admins. Los duplicados exactos se omiten automáticamente.',
			},
			{
				step: '02',
				title: 'Usa el sandbox, tus claves IA o servidor privado',
				detail:
					'Empieza en el sandbox guiado, conecta tus claves cifradas de OpenAI, Claude o Grok, o conecta servidores privados de chat e indexación con detección automática de modelos. La facturación sigue siempre a nombre de tu empresa.',
			},
			{
				step: '03',
				title: 'Revisa citas por página y pasos de verificación',
				detail:
					'Elige lectura rápida para texto limpio o extracción profunda para tablas, Excel, presentaciones y PDFs escaneados. Haz clic en cada cita numerada para abrir el extracto exacto y el razonamiento detrás de la respuesta.',
			},
		],
	},
	useCases: {
		title:
			'Cómo usan Keystone equipos no técnicos en 12 formatos de archivo y 5 idiomas',
		headers: {
			workflow: 'Flujo de trabajo',
			audience: 'Quién lo usa',
			outcome: 'Resultado concreto',
		},
		rows: [
			{
				workflow: 'Contratos y renovaciones',
				audience: 'Dirección General, Legal, Compras',
				outcome:
					'Extrae ventanas de renovación, límites de responsabilidad y plazos de aviso con citas clicables por página y comprobación paso a paso.',
			},
			{
				workflow: 'Paquetes directivos y gasto',
				audience: 'Fundadores, Finanzas, Operaciones',
				outcome:
					'Cruza tablas de gasto trimestral y notas de riesgo entre Excel y PDF, y exporta un informe en Markdown con un clic.',
			},
			{
				workflow: 'Manuales y archivos Admins',
				audience: 'Operaciones, RRHH, Dirección de planta o clínica',
				outcome:
					'Restringe archivos de RRHH y cumplimiento a administradores mientras el personal consulta guías aprobadas con página exacta.',
			},
			{
				workflow: 'Especificaciones y campo',
				audience: 'Equipos de hardware e industria',
				outcome:
					'Consulta manuales técnicos, cronogramas y logs en 12 formatos en español, inglés, alemán, árabe (RTL) o francés.',
			},
		],
	},
	faq: {
		title:
			'Preguntas frecuentes de fundadores sobre servidores privados, claves de IA y permisos',
		items: [
			{
				q: '¿Qué incluye el Sandbox Guiado gratuito?',
				a: 'El Sandbox Guiado permite abrir un espacio aislado de empresa con 25 chats y 3 subidas de documentos al día (hasta 40 páginas por PDF, máximo 25 MB por archivo y 10 peticiones por minuto), sin tarjeta de crédito.',
			},
			{
				q: '¿Los archivos subidos entrenan modelos de IA externos?',
				a: 'Al conectar tus claves de empresa de OpenAI, Anthropic (Claude) o xAI (Grok), las consultas pasan por tu propio acuerdo empresarial. Si usas servidores propios de chat e indexación, los archivos permanecen en tu infraestructura. En el Sandbox usa archivos de prueba.',
			},
			{
				q: '¿Podemos usar nuestros propios servidores en lugar de IA en la nube?',
				a: 'Sí. Los administradores pueden conectar varios servidores de chat propios y un servidor privado de indexación documental en Ajustes. Keystone detecta automáticamente los modelos disponibles y permite añadir IDs manuales.',
			},
			{
				q: '¿Cómo separa Keystone los documentos sensibles entre equipos?',
				a: 'Los documentos pueden guardarse por chat o en el archivo persistente organizado por áreas. Los admins pueden etiquetar documentos como Solo Admins, y los usuarios pueden activar Fidelidad Estricta sobre archivos o áreas elegidas.',
			},
			{
				q: '¿Qué formatos de archivo e idiomas se admiten?',
				a: 'Keystone indexa 12 formatos hasta 25 MB (.pdf, .docx, .xlsx, .pptx, .txt, .md, .markdown, .csv, .json, .yml, .yaml, .log) omitiendo duplicados exactos. La interfaz está en español, inglés, alemán, árabe (RTL) y francés.',
			},
			{
				q: '¿Puede Asynx personalizar o instalar Keystone en nuestro entorno?',
				a: 'Sí. Asynx trabaja directo con fundadores para instalar instancias privadas, integrar flujos internos o asumir desarrollos de producto. Conservas todo el código y cuentas, con respuesta en 4 horas hábiles.',
			},
		],
	},
	auth: {
		backLabel: 'Keystone',
		byAsynx: 'por Asynx',
		subtitle: 'Espacio privado de IA empresarial',
		evaluatingPrompt: '¿Quieres una configuración guiada para tu equipo?',
		requestDemoCta: 'Agendar llamada con fundador',
		complianceLine:
			'12 formatos · Acceso por departamento · Tus claves o servidor privado',
		previewBadge: 'VISTA PREVIA',
		previews: [
			{
				id: 'chat',
				caption: 'Respuestas citadas de tus archivos',
				tag: 'Búsqueda interna',
				imageSrc: '/images/showcase/keystone-chat-preview.jpg',
			},
			{
				id: 'models',
				caption: 'OpenAI, Claude, Grok o Privado',
				tag: 'Elección de modelo',
				imageSrc: '/images/showcase/keystone-models-preview.jpg',
			},
			{
				id: 'settings',
				caption: 'Control estricto de acceso y datos',
				tag: 'Privacidad',
				imageSrc: '/images/showcase/keystone-settings-preview.jpg',
			},
		],
	},
	contact: {
		eyebrow: 'HABLA CON ASYNX',
		title: 'Pon tu IA y tu software en manos confiables.',
		subtitle:
			'Habla directamente con los fundadores de Asynx sobre implementar Keystone en tu empresa o asumir tu hoja de ruta tecnológica.',
		trustTitle: 'Por qué los fundadores trabajan con Asynx',
		trustPoints: [
			{
				title: 'Ejecución directa liderada por fundadores',
				detail:
					'Trabajas con el equipo que planifica, construye y sigue responsable tras el lanzamiento.',
			},
			{
				title: 'Trayectoria operativa comprobada',
				detail:
					'Valoración 5.0★ en Clutch, 30+ plataformas clientes operadas y más de 100.000 registros diarios.',
			},
			{
				title: 'Relevos operativos en menos de 10 días',
				detail:
					'Experiencia verificada en operaciones de salud, legal, logística e industria conectada.',
			},
			{
				title: 'Respuesta en 4h hábiles y propiedad total',
				detail:
					'Conservas el código y todas las cuentas en la nube a nombre de tu propia empresa.',
			},
		],
		posturesTitle: 'Cómo puedes usar Keystone',
		postures: [
			{
				label: 'Sandbox guiado',
				detail: '25 chats diarios y 3 PDFs (hasta 40 páginas), sin tarjeta.',
			},
			{
				label: 'Tus propias claves IA',
				detail: 'Conecta directamente tu cuenta de OpenAI, Claude o Grok.',
			},
			{
				label: 'Alojamiento en servidor privado',
				detail:
					'Servidores propios de chat e indexación con detección automática de modelos.',
			},
		],
		form: {
			nameLabel: 'Nombre completo',
			namePlaceholder: 'Sofía Navarro',
			emailLabel: 'Correo profesional',
			emailPlaceholder: 'sofia@empresa.es',
			companyLabel: 'Empresa',
			companyPlaceholder: 'Vértice Operaciones S.L.',
			roleLabel: 'Cargo',
			rolePlaceholder: 'Fundadora / Directora General',
			phoneLabel: 'Teléfono (Opcional)',
			phonePlaceholder: '+34 91 123 45 67',
			teamSizeLabel: 'Tamaño del equipo',
			teamSizePlaceholder: 'Seleccionar tamaño',
			teamSizeOptions: [
				{ value: '1-10', label: '1–10 usuarios' },
				{ value: '11-50', label: '11–50 usuarios' },
				{ value: '51-250', label: '51–250 usuarios' },
				{ value: '251-1000', label: '251–1.000 usuarios' },
				{ value: '1000+', label: '1.000+ usuarios' },
			],
			deploymentLabel: '¿Qué te interesa explorar?',
			deploymentOptions: [
				{ value: 'cloud_byok', label: 'Keystone con nuestras claves IA' },
				{ value: 'private_mlx', label: 'Keystone en servidor privado' },
				{ value: 'managed_sandbox', label: 'Prueba guiada de Keystone' },
				{
					value: 'enterprise_evaluation',
					label: 'Proyecto de IA o software a medida con Asynx',
				},
			],
			messageLabel: '¿Qué quieres resolver?',
			messagePlaceholder:
				'Cuéntanos sobre tu equipo, flujos documentales u objetivos de producto...',
			submitBtn: 'Agendar llamada con fundador',
			submittingBtn: 'Enviando...',
			privacyNote:
				'Usado únicamente para coordinar tu consulta y presentación.',
		},
		validation: {
			nameRequired: 'Introduce tu nombre completo (al menos 2 caracteres).',
			emailInvalid: 'Introduce una dirección de correo válida.',
			companyRequired: 'Introduce el nombre de tu empresa.',
			messageRequired:
				'Cuéntanos brevemente qué quieres resolver (al menos 10 caracteres).',
		},
		success: {
			title: 'Consulta recibida.',
			description:
				'Gracias. Un fundador de Asynx revisará tu mensaje y te responderá en un máximo de 4 horas hábiles.',
			emailNote: 'Confirmación enviada desde noreply@asynx.in.',
			sendAnotherBtn: 'Enviar otra consulta',
			backHomeBtn: 'Volver a Keystone',
		},
		error: {
			generic: 'No se pudo enviar ahora mismo. Inténtalo de nuevo.',
			rateLimit: 'Demasiadas solicitudes. Espera un momento e inténtalo otra vez.',
		},
	},
};
