'use client';

import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import CodeBlock from './CodeBlock';
import { cn } from '@/src/lib/utils';
import type { Components } from 'react-markdown';

interface MarkdownRendererProps {
	content: string;
	isStreaming?: boolean;
	className?: string;
}

const mdComponents: Components = {
	p({ children }) {
		return (
			<p className="leading-[1.7] [&:not(:first-child)]:mt-4 text-[15px] text-foreground/90">
				{children}
			</p>
		);
	},
	h1({ children }) {
		return (
			<h1 className="mt-6 mb-3 text-xl font-semibold tracking-tight text-foreground">
				{children}
			</h1>
		);
	},
	h2({ children }) {
		return (
			<h2 className="mt-5 mb-2.5 text-lg font-semibold tracking-tight text-foreground">
				{children}
			</h2>
		);
	},
	h3({ children }) {
		return (
			<h3 className="mt-4 mb-2 text-[15.5px] font-semibold text-foreground">
				{children}
			</h3>
		);
	},
	ul({ children }) {
		return (
			<ul className="mt-3 space-y-1.5 pl-5 list-disc marker:text-primary/65">
				{children}
			</ul>
		);
	},
	ol({ children }) {
		return (
			<ol className="mt-3 space-y-1.5 pl-5 list-decimal marker:text-primary/70 marker:font-medium">
				{children}
			</ol>
		);
	},
	li({ children }) {
		return (
			<li className="text-[15px] leading-[1.65] text-foreground/90">
				{children}
			</li>
		);
	},
	strong({ children }) {
		return (
			<strong className="font-semibold text-foreground">{children}</strong>
		);
	},
	em({ children }) {
		return <em className="italic text-foreground/85">{children}</em>;
	},
	blockquote({ children }) {
		return (
			<blockquote className="mt-4 border-l-2 border-primary/50 pl-4 italic text-muted-foreground">
				{children}
			</blockquote>
		);
	},
	hr() {
		return <hr className="my-5 border-border" />;
	},
	a({ href, children }) {
		return (
			<a
				href={href}
				target="_blank"
				rel="noopener noreferrer"
				className="text-primary underline decoration-primary/35 underline-offset-3 hover:decoration-primary transition-colors"
			>
				{children}
			</a>
		);
	},
	table({ children }) {
		return (
			<div className="mt-4 overflow-x-auto rounded-xl border border-border bg-card">
				<table className="w-full text-[13.5px]">{children}</table>
			</div>
		);
	},
	thead({ children }) {
		return (
			<thead className="bg-muted/70 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground border-b border-border">
				{children}
			</thead>
		);
	},
	tr({ children }) {
		return <tr className="border-b border-border last:border-0">{children}</tr>;
	},
	th({ children }) {
		return <th className="px-4 py-2.5 text-left font-semibold">{children}</th>;
	},
	td({ children }) {
		return (
			<td className="px-4 py-2.5 text-foreground/85 align-top">{children}</td>
		);
	},
	code({ children, className: langClass }) {
		const isInline = !langClass;
		if (isInline) {
			return (
				<code className="rounded-md bg-muted px-1.5 py-0.5 text-[13px] font-mono text-primary border border-border/70">
					{children}
				</code>
			);
		}
		const lang = langClass?.replace('language-', '');
		return (
			<CodeBlock code={String(children).replace(/\n$/, '')} lang={lang} />
		);
	},
	pre({ children }) {
		return <>{children}</>;
	},
};

export default function MarkdownRenderer({
	content,
	isStreaming = false,
	className,
}: MarkdownRendererProps) {
	return (
		<div className={cn('max-w-none text-foreground', className)}>
			<ReactMarkdown remarkPlugins={[remarkGfm]} components={mdComponents}>
				{content}
			</ReactMarkdown>
			{isStreaming && (
				<span
					className="cursor-blink ml-0.5 inline-block"
					aria-hidden="true"
				/>
			)}
		</div>
	);
}
