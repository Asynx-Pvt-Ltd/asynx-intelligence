'use client';

import { useEffect, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { useCopyToClipboard } from '@/src/hooks/useCopyToClipboard';
import { useThemePreference } from '@/src/hooks/useThemePreference';
import { cn } from '@/src/lib/utils';
import { highlightCodeToHtml } from '@/src/lib/shiki';

interface CodeBlockProps {
	code: string;
	lang?: string;
	className?: string;
}

export default function CodeBlock({ code, lang, className }: CodeBlockProps) {
	const { copied, copy } = useCopyToClipboard(1800);
	const [highlightedHtml, setHighlightedHtml] = useState<string | null>(null);
	const { resolvedMode } = useThemePreference();
	const isDark = resolvedMode === 'dark';

	useEffect(() => {
		let cancelled = false;

		const runHighlight = async () => {
			const html = await highlightCodeToHtml(code, lang, isDark);
			if (!cancelled) {
				setHighlightedHtml(html);
			}
		};

		void runHighlight();

		return () => {
			cancelled = true;
		};
	}, [code, lang, isDark]);

	const displayLang = lang && lang !== 'text' ? lang : 'code';

	return (
		<div
			className={cn(
				'group relative my-4 overflow-hidden rounded-xl border border-border',
				'bg-[#f8f7f4] dark:bg-[#0d1117]',
				className,
			)}
		>
			{/* Top bar */}
			<div
				className={cn(
					'flex items-center justify-between px-4 py-2 border-b border-border/80',
					'bg-[#f1efe9] dark:bg-[#121720]',
				)}
			>
				<span className="text-[11px] font-mono text-muted-foreground lowercase tracking-wide">
					{displayLang}
				</span>

				<button
					type="button"
					onClick={() => void copy(code)}
					aria-label={copied ? 'Copied!' : 'Copy code'}
					className={cn(
						'flex items-center gap-1.5 rounded-md px-2 py-1 cursor-pointer',
						'text-[11.5px] font-medium transition-colors duration-150',
						copied
							? 'text-primary bg-primary-subtle'
							: 'text-muted-foreground hover:text-foreground hover:bg-muted/80',
					)}
				>
					{copied ? (
						<>
							<Check className="h-3 w-3" />
							<span>Copied</span>
						</>
					) : (
						<>
							<Copy className="h-3 w-3" />
							<span>Copy</span>
						</>
					)}
				</button>
			</div>

			{/* Highlighted or fallback code */}
			{highlightedHtml ? (
				<div
					className={cn(
						'overflow-x-auto px-4 py-3.5 text-[13px] leading-relaxed font-mono scrollbar-thin',
						'[&_pre]:!bg-transparent [&_pre]:!p-0 [&_pre]:!m-0 [&_code]:font-mono',
					)}
					dangerouslySetInnerHTML={{ __html: highlightedHtml }}
				/>
			) : (
				<pre
					className={cn(
						'overflow-x-auto px-4 py-3.5',
						'text-[13px] leading-relaxed font-mono',
						'text-foreground scrollbar-thin',
					)}
				>
					<code>{code}</code>
				</pre>
			)}
		</div>
	);
}
