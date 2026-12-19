'use client';

import { motion } from 'framer-motion';
import { Database, Loader2, Sparkles } from 'lucide-react';
import { cn } from '@/src/lib/utils';

interface VaultEmptyStateProps {
	hasActiveFilters: boolean;
	isSeedingDemo: boolean;
	onClearFilters: () => void;
	onSeedDemo: () => void;
}

export function VaultEmptyState({
	hasActiveFilters,
	isSeedingDemo,
	onClearFilters,
	onSeedDemo,
}: VaultEmptyStateProps) {
	if (hasActiveFilters) {
		return (
			<div className="rounded-2xl border border-border/60 bg-card/40 px-6 py-10 text-center space-y-2">
				<p className="text-[13.5px] font-medium text-foreground">
					No documents match your filters
				</p>
				<button
					type="button"
					onClick={onClearFilters}
					className="text-[12.5px] font-medium text-primary hover:underline cursor-pointer"
				>
					Clear filters
				</button>
			</div>
		);
	}

	return (
		<div className="rounded-2xl border border-border/70 bg-card/55 px-6 py-12 text-center space-y-4">
			<div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl border border-primary/25 bg-primary-subtle text-primary">
				<Database className="h-5 w-5" />
			</div>
			<div className="mx-auto max-w-md space-y-1.5">
				<h3 className="text-[14.5px] font-semibold text-foreground">
					Your organization vault is empty
				</h3>
				<p className="text-[12.5px] leading-relaxed text-muted-foreground">
					Upload company documents above, or load a sample vault to test search
					and citations.
				</p>
			</div>
			<div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
				<motion.button
					type="button"
					whileTap={{ scale: 0.97 }}
					onClick={onSeedDemo}
					disabled={isSeedingDemo}
					className={cn(
						'inline-flex items-center gap-2 rounded-xl px-4 py-2 cursor-pointer',
						'bg-primary text-primary-foreground text-[13px] font-medium shadow-xs',
						'hover:bg-primary/90 transition-colors disabled:opacity-60',
					)}
				>
					{isSeedingDemo ? (
						<Loader2 className="h-3.5 w-3.5 animate-spin" />
					) : (
						<Sparkles className="h-3.5 w-3.5" />
					)}
					<span>
						{isSeedingDemo
							? 'Loading sample vault…'
							: 'Load Sample Vault'}
					</span>
				</motion.button>
			</div>
		</div>
	);
}
