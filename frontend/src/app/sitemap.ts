import type { MetadataRoute } from 'next';
import { SUPPORTED_LOCALES } from '@/src/i18n/locales';

const baseUrl = (
	process.env.NEXT_PUBLIC_APP_URL || 'https://keystone.asynx.in'
).replace(/\/+$/, '');

const CONTENT_LAST_MODIFIED = '2026-12-19';

function buildLanguageAlternates(path: string): Record<string, string> {
	const entries: Record<string, string> = {};
	for (const locale of SUPPORTED_LOCALES) {
		entries[locale] = locale === 'en' ? `${baseUrl}${path}` : `${baseUrl}${path}?lang=${locale}`;
	}
	entries['x-default'] = `${baseUrl}${path}`;
	return entries;
}

export default function sitemap(): MetadataRoute.Sitemap {
	const localizedHomeEntries: MetadataRoute.Sitemap = SUPPORTED_LOCALES.filter(
		(locale) => locale !== 'en',
	).map((locale) => ({
		url: `${baseUrl}/?lang=${locale}`,
		lastModified: CONTENT_LAST_MODIFIED,
		changeFrequency: 'weekly',
		priority: 0.85,
		alternates: {
			languages: buildLanguageAlternates('/'),
		},
	}));

	const localizedContactEntries: MetadataRoute.Sitemap =
		SUPPORTED_LOCALES.filter((locale) => locale !== 'en').map((locale) => ({
			url: `${baseUrl}/contact?lang=${locale}`,
			lastModified: CONTENT_LAST_MODIFIED,
			changeFrequency: 'monthly',
			priority: 0.75,
			alternates: {
				languages: buildLanguageAlternates('/contact'),
			},
		}));

	return [
		{
			url: `${baseUrl}/`,
			lastModified: CONTENT_LAST_MODIFIED,
			changeFrequency: 'weekly',
			priority: 1.0,
			alternates: {
				languages: buildLanguageAlternates('/'),
			},
		},
		{
			url: `${baseUrl}/contact`,
			lastModified: CONTENT_LAST_MODIFIED,
			changeFrequency: 'monthly',
			priority: 0.9,
			alternates: {
				languages: buildLanguageAlternates('/contact'),
			},
		},
		...localizedHomeEntries,
		...localizedContactEntries,
	];
}
