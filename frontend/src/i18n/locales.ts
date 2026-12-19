export const SUPPORTED_LOCALES = ['en', 'de', 'ar', 'fr', 'es'] as const;

export type Locale = (typeof SUPPORTED_LOCALES)[number];

export const DEFAULT_LOCALE: Locale = 'en';

export interface LocaleMeta {
	code: Locale;
	shortLabel: string;
	nativeName: string;
	englishName: string;
	dir: 'ltr' | 'rtl';
	hreflang: string;
	ogLocale: string;
}

export const LOCALE_META: Record<Locale, LocaleMeta> = {
	en: {
		code: 'en',
		shortLabel: 'EN',
		nativeName: 'English',
		englishName: 'English',
		dir: 'ltr',
		hreflang: 'en',
		ogLocale: 'en_US',
	},
	de: {
		code: 'de',
		shortLabel: 'DE',
		nativeName: 'Deutsch',
		englishName: 'German',
		dir: 'ltr',
		hreflang: 'de',
		ogLocale: 'de_DE',
	},
	ar: {
		code: 'ar',
		shortLabel: 'AR',
		nativeName: 'العربية',
		englishName: 'Arabic',
		dir: 'rtl',
		hreflang: 'ar',
		ogLocale: 'ar_AE',
	},
	fr: {
		code: 'fr',
		shortLabel: 'FR',
		nativeName: 'Français',
		englishName: 'French',
		dir: 'ltr',
		hreflang: 'fr',
		ogLocale: 'fr_FR',
	},
	es: {
		code: 'es',
		shortLabel: 'ES',
		nativeName: 'Español',
		englishName: 'Spanish',
		dir: 'ltr',
		hreflang: 'es',
		ogLocale: 'es_ES',
	},
};

export function isLocale(value: unknown): value is Locale {
	return (
		typeof value === 'string' &&
		(SUPPORTED_LOCALES as readonly string[]).includes(value)
	);
}

export function normalizeLocale(value: string | null | undefined): Locale | null {
	if (!value) return null;
	const lower = value.trim().toLowerCase();
	if (isLocale(lower)) return lower;
	const primary = lower.split(/[-_]/)[0];
	return isLocale(primary) ? primary : null;
}

export function isRtlLocale(locale: Locale): boolean {
	return LOCALE_META[locale].dir === 'rtl';
}
