'use client';

import React, {
	createContext,
	useCallback,
	useContext,
	useEffect,
	useMemo,
	useSyncExternalStore,
} from 'react';
import { ar } from '@/src/i18n/dictionaries/ar';
import { de } from '@/src/i18n/dictionaries/de';
import { en, type Dictionary } from '@/src/i18n/dictionaries/en';
import { es } from '@/src/i18n/dictionaries/es';
import { fr } from '@/src/i18n/dictionaries/fr';
import {
	DEFAULT_LOCALE,
	isRtlLocale,
	LOCALE_META,
	normalizeLocale,
	type Locale,
} from '@/src/i18n/locales';

const STORAGE_KEY = 'keystone_locale';
const LOCALE_EVENT = 'keystone-locale-change';

const DICTIONARIES: Record<Locale, Dictionary> = {
	en,
	de,
	ar,
	fr,
	es,
};

interface I18nContextValue {
	locale: Locale;
	dir: 'ltr' | 'rtl';
	isRtl: boolean;
	t: Dictionary;
	setLocale: (nextLocale: Locale) => void;
}

const I18nContext = createContext<I18nContextValue>({
	locale: DEFAULT_LOCALE,
	dir: 'ltr',
	isRtl: false,
	t: en,
	setLocale: () => {},
});

function applyDocumentLocale(locale: Locale) {
	if (typeof document === 'undefined') return;
	const dir = isRtlLocale(locale) ? 'rtl' : 'ltr';
	document.documentElement.lang = locale;
	document.documentElement.dir = dir;
}

function readClientLocaleSnapshot(): Locale {
	if (typeof window === 'undefined') return DEFAULT_LOCALE;
	const params = new URLSearchParams(window.location.search);
	const urlLocale = normalizeLocale(params.get('lang'));
	if (urlLocale) return urlLocale;

	try {
		return normalizeLocale(window.localStorage.getItem(STORAGE_KEY)) ?? DEFAULT_LOCALE;
	} catch {
		return DEFAULT_LOCALE;
	}
}

function subscribeLocale(callback: () => void): () => void {
	if (typeof window === 'undefined') return () => {};
	window.addEventListener(LOCALE_EVENT, callback);
	window.addEventListener('storage', callback);
	window.addEventListener('popstate', callback);
	return () => {
		window.removeEventListener(LOCALE_EVENT, callback);
		window.removeEventListener('storage', callback);
		window.removeEventListener('popstate', callback);
	};
}

function getServerLocaleSnapshot(): Locale {
	return DEFAULT_LOCALE;
}

/**
 * Hydration-safe i18n provider using `useSyncExternalStore`.
 * Renders `'en'` during SSR/hydration, then resolves `?lang=` or `localStorage`
 * and keeps `document.documentElement.lang` and `dir` synchronized.
 */
export function I18nProvider({ children }: { children: React.ReactNode }) {
	const locale = useSyncExternalStore(
		subscribeLocale,
		readClientLocaleSnapshot,
		getServerLocaleSnapshot,
	);

	useEffect(() => {
		applyDocumentLocale(locale);
		const urlLocale = normalizeLocale(
			new URLSearchParams(window.location.search).get('lang'),
		);
		if (urlLocale) {
			try {
				window.localStorage.setItem(STORAGE_KEY, urlLocale);
			} catch {
				// Ignore storage access errors in restricted browsers
			}
		}
	}, [locale]);

	const setLocale = useCallback((nextLocale: Locale) => {
		applyDocumentLocale(nextLocale);

		if (typeof window !== 'undefined') {
			try {
				window.localStorage.setItem(STORAGE_KEY, nextLocale);
			} catch {
				// Ignore storage access errors
			}

			try {
				const url = new URL(window.location.href);
				url.searchParams.set('lang', nextLocale);
				window.history.replaceState(null, '', url.toString());
			} catch {
				// Ignore history replace errors
			}

			window.dispatchEvent(new Event(LOCALE_EVENT));
		}
	}, []);

	const value = useMemo<I18nContextValue>(() => {
		const meta = LOCALE_META[locale];
		return {
			locale,
			dir: meta.dir,
			isRtl: meta.dir === 'rtl',
			t: DICTIONARIES[locale] ?? en,
			setLocale,
		};
	}, [locale, setLocale]);

	return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
	return useContext(I18nContext);
}
