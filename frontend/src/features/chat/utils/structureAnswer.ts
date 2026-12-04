import type {
	StructuredSection,
	StructuredView,
} from '../types/structureAnswer.types';

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null;
}

/**
 * Parses a raw assistant response (JSON or markdown) into a structured view model,
 * returning `null` when the input is empty.
 */
export function structureAnswer(raw: string): StructuredView | null {
	if (!raw.trim()) return null;

	try {
		const parsed: unknown = JSON.parse(raw);

		if (isRecord(parsed) && typeof parsed.type === 'string') {
			const sections = Array.isArray(parsed.sections)
				? parsed.sections.filter(isRecord).map((s) => ({
						heading: String(s.heading ?? ''),
						body: String(s.body ?? ''),
					}))
				: null;

			const bullets = Array.isArray(parsed.bullets)
				? parsed.bullets.map((b) => String(b))
				: null;

			return {
				type: parsed.type as StructuredView['type'],
				title: typeof parsed.title === 'string' ? parsed.title : undefined,
				overview: undefined,
				sections,
				bullets,
				rawText: typeof parsed.rawText === 'string' ? parsed.rawText : undefined,
			};
		}
	} catch {
		/* Not JSON, fall through to markdown parsing */
	}

	const lines = raw
		.split(/\r?\n/)
		.map((l) => l.trim())
		.filter(Boolean);

	if (lines.length === 0) {
		return null;
	}

	let title: string | undefined;
	const startIndex = 1;

	if (lines[0].startsWith('# ')) {
		title = lines[0].slice(2).trim() || undefined;
	} else {
		title = lines[0] || undefined;
	}

	const sections: StructuredSection[] = [];
	const bullets: string[] = [];

	let currentSection: StructuredSection | null = null;
	const overviewLines: string[] = [];
	let inOverview = true;

	for (let i = startIndex; i < lines.length; i++) {
		const line = lines[i];

		if (line.startsWith('## ')) {
			if (currentSection) {
				sections.push(currentSection);
			}

			const headingText = line.slice(3).trim() || 'Section';
			currentSection = { heading: headingText, body: '' };
			inOverview = false;
			continue;
		}

		if (/^[-*•]\s+/.test(line)) {
			const bulletText = line.replace(/^[-*•]\s+/, '').trim();
			bullets.push(bulletText);

			if (currentSection) {
				currentSection.body = currentSection.body
					? `${currentSection.body}\n- ${bulletText}`
					: `- ${bulletText}`;
			}
			continue;
		}

		if (inOverview) {
			overviewLines.push(line);
		} else if (!currentSection) {
			currentSection = { heading: 'Details', body: line };
		} else {
			currentSection.body = currentSection.body
				? `${currentSection.body}\n${line}`
				: line;
		}
	}

	if (currentSection) {
		sections.push(currentSection);
	}

	const overview =
		overviewLines.length > 0 ? overviewLines.join('\n') : undefined;

	return {
		type: 'explanation',
		title,
		overview,
		sections,
		bullets,
		rawText: undefined,
	};
}
