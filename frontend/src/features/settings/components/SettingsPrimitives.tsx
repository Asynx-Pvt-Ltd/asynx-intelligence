import { cn } from '@/src/lib/utils';

export function SectionHeader({
	title,
	description,
	rightSlot,
}: {
	title: string;
	description?: string;
	rightSlot?: React.ReactNode;
}) {
	return (
		<div className="mb-4 flex flex-wrap items-start justify-between gap-3">
			<div className="min-w-0">
				<h2 className="text-[13.5px] font-semibold tracking-tight text-foreground">
					{title}
				</h2>
				{description && (
					<p className="mt-0.5 text-[12px] text-muted-foreground/80">
						{description}
					</p>
				)}
			</div>
			{rightSlot && <div className="shrink-0">{rightSlot}</div>}
		</div>
	);
}

export function Card({
	children,
	className,
	...props
}: React.HTMLAttributes<HTMLDivElement>) {
	return (
		<div
			{...props}
			className={cn(
				'rounded-2xl border border-border/60 bg-card/85 overflow-hidden',
				className,
			)}
		>
			{children}
		</div>
	);
}

export function Row({
	label,
	description,
	children,
	border = true,
}: {
	label: string;
	description?: string;
	children?: React.ReactNode;
	border?: boolean;
}) {
	return (
		<div
			className={cn(
				'flex items-center justify-between gap-6 px-5 py-4',
				border && 'border-b border-border/60 last:border-0',
			)}
		>
			<div className="min-w-0 flex-1">
				<p className="text-[13px] font-medium text-foreground">{label}</p>
				{description && (
					<p className="mt-0.5 text-[12px] text-muted-foreground/80 leading-relaxed">
						{description}
					</p>
				)}
			</div>
			{children && <div className="shrink-0">{children}</div>}
		</div>
	);
}
