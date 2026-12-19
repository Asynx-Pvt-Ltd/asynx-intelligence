import { auth } from '@clerk/nextjs/server';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import LandingPage from '@/src/features/landing/components/LandingPage';
import {
	DEFAULT_LOCALE,
	LOCALE_META,
	normalizeLocale,
	type Locale,
} from '@/src/i18n/locales';

const HOME_META_BY_LOCALE: Record<
	Locale,
	{ title: string; description: string; ogTitle: string; ogDescription: string }
> = {
	en: {
		title: 'Keystone by Asynx | Cited Company AI, Your Keys or Server',
		description:
			'Page-cited AI for 11–250 person teams across 12 file formats. Set department access and use your own AI keys or private server. Free sandbox.',
		ogTitle: 'Keystone by Asynx: Cited Company AI on Your Keys or Server',
		ogDescription:
			'Department-locked AI across 12 file formats with page citations. Use OpenAI, Claude, Grok keys, or a private server. Free 25-chat sandbox.',
	},
	de: {
		title: 'Keystone by Asynx | Firmen-KI mit Belegen, eigene Keys/Server',
		description:
			'KI mit exakten Seitenbelegen über 12 Dateiformate für Teams mit 11–250 Mitarbeitenden. Abteilungsrechte, eigene KI-Schlüssel oder privater Server.',
		ogTitle: 'Keystone by Asynx: Firmen-KI mit Belegen auf eigenen Keys oder Server',
		ogDescription:
			'Abteilungsgetrennte KI für 12 Formate mit Seitenbelegen. OpenAI, Claude, Grok oder privater Server. Kostenlose 25-Chat-Sandbox.',
	},
	ar: {
		title: 'Keystone by Asynx | ذكاء اصطناعي لشركتك بمفاتيحك أو خادمك الخاص',
		description:
			'إجابات موثقة بأرقام الصفحات عبر 12 صيغة ملفات لفرق من 11 إلى 250 موظفاً. صلاحيات للأقسام ومفاتيحك الخاصة أو خادمك المحلي.',
		ogTitle: 'Keystone by Asynx: ذكاء اصطناعي موثق بالصفحات على مفاتيحك أو خادمك',
		ogDescription:
			'ملفات معزولة للأقسام عبر 12 صيغة مع استشهاد بالصفحات. مفاتيح OpenAI أو Claude أو Grok أو خادم خاص. تجربة مجانية 25 محادثة.',
	},
	fr: {
		title: 'Keystone by Asynx | IA d’entreprise sourcée, vos clés ou serveur',
		description:
			'Réponses sourcées par page sur 12 formats pour équipes de 11 à 250 personnes. Droits par service, vos clés IA ou serveur privé. Bac à sable gratuit.',
		ogTitle: 'Keystone by Asynx : IA sourcée par page sur vos clés ou serveur',
		ogDescription:
			'IA cloisonnée par service sur 12 formats avec citations exactes. Clés OpenAI, Claude, Grok ou serveur privé. Essai gratuit 25 échanges.',
	},
	es: {
		title: 'Keystone by Asynx | IA de empresa con citas, tus claves o servidor',
		description:
			'Respuestas con citas de página en 12 formatos para equipos de 11 a 250 personas. Acceso por área y tus claves de IA o servidor privado.',
		ogTitle: 'Keystone by Asynx: IA con citas en tus claves o servidor privado',
		ogDescription:
			'IA aislada por área en 12 formatos con citas de página. Claves OpenAI, Claude, Grok o servidor privado. Entorno gratuito de 25 chats.',
	},
};

export async function generateMetadata({
	searchParams,
}: {
	searchParams: Promise<{ lang?: string | string[] }>;
}): Promise<Metadata> {
	const resolved = await searchParams;
	const rawLang = Array.isArray(resolved?.lang)
		? resolved.lang[0]
		: resolved?.lang;
	const locale = normalizeLocale(rawLang) ?? DEFAULT_LOCALE;
	const localized = HOME_META_BY_LOCALE[locale];
	const canonicalPath = locale === 'en' ? '/' : `/?lang=${locale}`;

	return {
		title: { absolute: localized.title },
		description: localized.description,
		alternates: {
			canonical: canonicalPath,
			languages: {
				en: '/',
				de: '/?lang=de',
				ar: '/?lang=ar',
				fr: '/?lang=fr',
				es: '/?lang=es',
				'x-default': '/',
			},
		},
		openGraph: {
			type: 'website',
			url: canonicalPath,
			siteName: 'Keystone by Asynx',
			title: localized.ogTitle,
			description: localized.ogDescription,
			locale: LOCALE_META[locale].ogLocale,
			alternateLocale: ['en_US', 'de_DE', 'ar_AE', 'fr_FR', 'es_ES'].filter(
				(item) => item !== LOCALE_META[locale].ogLocale,
			),
		},
		twitter: {
			card: 'summary_large_image',
			title: localized.ogTitle,
			description: localized.ogDescription,
		},
		other: {
			'content-language': locale,
		},
	};
}

export default async function RootPage() {
	const { userId } = await auth({ treatPendingAsSignedOut: false });

	if (userId) {
		redirect('/workspace');
	}

	return <LandingPage />;
}
