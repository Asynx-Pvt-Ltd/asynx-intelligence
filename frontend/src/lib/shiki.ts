import type { HighlighterGeneric, BundledLanguage, BundledTheme } from 'shiki';

type ShikiHighlighter = HighlighterGeneric<BundledLanguage, BundledTheme>;

let highlighterPromise: Promise<ShikiHighlighter> | null = null;

const PRELOADED_LANGS: BundledLanguage[] = [
	'typescript',
	'tsx',
	'javascript',
	'jsx',
	'python',
	'bash',
	'json',
	'sql',
	'yaml',
	'markdown',
	'css',
	'html',
];

const LANG_ALIASES: Record<string, BundledLanguage> = {
	ts: 'typescript',
	js: 'javascript',
	py: 'python',
	sh: 'bash',
	shell: 'bash',
	zsh: 'bash',
	yml: 'yaml',
	md: 'markdown',
	psql: 'sql',
};

async function getShikiHighlighter(): Promise<ShikiHighlighter> {
	if (!highlighterPromise) {
		highlighterPromise = import('shiki').then(({ createHighlighter }) =>
			createHighlighter({
				themes: ['github-light', 'github-dark'],
				langs: PRELOADED_LANGS,
			}),
		);
	}
	return highlighterPromise;
}

/**
 * Highlights source code into HTML using Shiki's dual-theme output.
 * Falls back gracefully to null if the language is unsupported or Shiki fails.
 */
export async function highlightCodeToHtml(
	code: string,
	lang: string | undefined,
	isDark: boolean,
): Promise<string | null> {
	const rawLang = (lang ?? '').trim().toLowerCase();
	if (!rawLang || rawLang === 'text' || rawLang === 'plaintext') {
		return null;
	}

	const normalized = (LANG_ALIASES[rawLang] ?? rawLang) as BundledLanguage;

	try {
		const highlighter = await getShikiHighlighter();
		const loadedLangs = highlighter.getLoadedLanguages();

		if (!loadedLangs.includes(normalized)) {
			try {
				await highlighter.loadLanguage(normalized);
			} catch {
				return null;
			}
		}

		return highlighter.codeToHtml(code, {
			lang: normalized,
			theme: isDark ? 'github-dark' : 'github-light',
		});
	} catch {
		return null;
	}
}
