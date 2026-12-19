import type { MetadataRoute } from 'next';

const baseUrl = (
	process.env.NEXT_PUBLIC_APP_URL || 'https://keystone.asynx.in'
).replace(/\/+$/, '');

const PRIVATE_PATHS = [
	'/api/',
	'/chat/',
	'/settings',
	'/documents',
	'/workspace',
	'/sign-in',
	'/sign-up',
];

export default function robots(): MetadataRoute.Robots {
	return {
		rules: [
			{
				userAgent: [
					'Googlebot',
					'Bingbot',
					'OAI-SearchBot',
					'PerplexityBot',
					'Claude-SearchBot',
					'meta-webindexer',
					'facebookexternalhit',
				],
				allow: '/',
				disallow: PRIVATE_PATHS,
			},
			{
				userAgent: [
					'GPTBot',
					'ClaudeBot',
					'meta-externalagent',
					'Google-Extended',
				],
				disallow: '/',
			},
			{
				userAgent: '*',
				allow: '/',
				disallow: PRIVATE_PATHS,
			},
		],
		sitemap: `${baseUrl}/sitemap.xml`,
	};
}
