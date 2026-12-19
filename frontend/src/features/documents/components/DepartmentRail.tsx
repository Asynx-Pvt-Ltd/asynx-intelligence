'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { FolderPlus, Loader2, Lock, Plus, Users, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type {
	CreateDepartmentPayload,
	Department,
	DocumentVisibility,
} from '@/src/features/documents/types/documentTypes';
import { cn } from '@/src/lib/utils';

interface DepartmentRailProps {
	departments: Department[];
	selectedDepartmentId: string | null;
	onSelectDepartment: (departmentId: string | null) => void;
	totalDocuments?: number;
	isAdmin: boolean;
	onCreateDepartment: (payload: CreateDepartmentPayload) => Promise<void>;
}

export default function DepartmentRail({
	departments,
	selectedDepartmentId,
	onSelectDepartment,
	totalDocuments,
	isAdmin,
	onCreateDepartment,
}: DepartmentRailProps) {
	const [isAdding, setIsAdding] = useState(false);
	const [name, setName] = useState('');
	const [description, setDescription] = useState('');
	const [visibility, setVisibility] =
		useState<DocumentVisibility>('all_members');
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [error, setError] = useState<string | null>(null);

	const handleSubmit = async (e: FormEvent) => {
		e.preventDefault();
		const trimmedName = name.trim();
		if (!trimmedName) {
			setError('Enter a department name.');
			return;
		}
		setIsSubmitting(true);
		setError(null);
		try {
			await onCreateDepartment({
				name: trimmedName,
				description: description.trim() || undefined,
				visibility,
			});
			setName('');
			setDescription('');
			setVisibility('all_members');
			setIsAdding(false);
		} catch (err) {
			setError(
				err instanceof Error ? err.message : 'Unable to create department.',
			);
		} finally {
			setIsSubmitting(false);
		}
	};

	return (
		<div className="space-y-2.5">
			<div className="flex flex-wrap items-center gap-1.5">
				<button
					type="button"
					onClick={() => onSelectDepartment(null)}
					className={cn(
						'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-medium cursor-pointer transition-colors',
						selectedDepartmentId === null
							? 'bg-primary text-primary-foreground shadow-xs'
							: 'border border-border/70 bg-card/70 text-muted-foreground hover:text-foreground hover:border-border',
					)}
				>
					<span>All departments</span>
					{typeof totalDocuments === 'number' && (
						<span
							className={cn(
								'rounded-full px-1.5 py-0 text-[10.5px] tabular-nums',
								selectedDepartmentId === null
									? 'bg-primary-foreground/20 text-primary-foreground'
									: 'bg-muted text-muted-foreground',
							)}
						>
							{totalDocuments}
						</span>
					)}
				</button>

				{departments.map((dept) => {
					const active = selectedDepartmentId === dept.id;
					return (
						<button
							key={dept.id}
							type="button"
							title={dept.description || dept.name}
							onClick={() => onSelectDepartment(active ? null : dept.id)}
							className={cn(
								'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-medium cursor-pointer transition-colors',
								active
									? 'bg-primary text-primary-foreground shadow-xs'
									: 'border border-border/70 bg-card/70 text-muted-foreground hover:text-foreground hover:border-border',
							)}
						>
							{dept.visibility === 'admins_only' && (
								<Lock className="h-3 w-3 opacity-80 shrink-0" />
							)}
							<span>{dept.name}</span>
							{typeof dept.document_count === 'number' && (
								<span
									className={cn(
										'rounded-full px-1.5 py-0 text-[10.5px] tabular-nums',
										active
											? 'bg-primary-foreground/20 text-primary-foreground'
											: 'bg-muted text-muted-foreground',
									)}
								>
									{dept.document_count}
								</span>
							)}
						</button>
					);
				})}

				{isAdmin && !isAdding && (
					<button
						type="button"
						onClick={() => {
							setError(null);
							setIsAdding(true);
						}}
						className={cn(
							'inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-[12px] font-medium cursor-pointer',
							'border border-dashed border-border/80 text-muted-foreground hover:text-primary hover:border-primary/45 transition-colors',
						)}
					>
						<Plus className="h-3 w-3" />
						<span>New department</span>
					</button>
				)}
			</div>

			<AnimatePresence>
				{isAdding && (
					<motion.form
						initial={{ opacity: 0, height: 0 }}
						animate={{ opacity: 1, height: 'auto' }}
						exit={{ opacity: 0, height: 0 }}
						transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
						onSubmit={handleSubmit}
						className="overflow-hidden"
					>
						<div className="rounded-xl border border-border/80 bg-card/85 p-3.5 space-y-3">
							<div className="flex items-center justify-between gap-2">
								<div className="flex items-center gap-2 text-[12.5px] font-semibold text-foreground">
									<FolderPlus className="h-3.5 w-3.5 text-primary" />
									<span>Create department</span>
								</div>
								<button
									type="button"
									onClick={() => setIsAdding(false)}
									aria-label="Cancel creating department"
									className="flex h-6 w-6 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
								>
									<X className="h-3.5 w-3.5" />
								</button>
							</div>

							<div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
								<input
									type="text"
									value={name}
									onChange={(e) => setName(e.target.value)}
									placeholder="e.g. Legal & Compliance"
									maxLength={100}
									autoFocus
									disabled={isSubmitting}
									aria-label="Department name"
									className="h-8.5 rounded-lg border border-border bg-background px-3 text-[12.5px] text-foreground placeholder:text-muted-foreground/60 outline-none focus:border-primary/50"
								/>
								<input
									type="text"
									value={description}
									onChange={(e) => setDescription(e.target.value)}
									placeholder="Optional description"
									maxLength={300}
									disabled={isSubmitting}
									aria-label="Department description"
									className="h-8.5 rounded-lg border border-border bg-background px-3 text-[12.5px] text-foreground placeholder:text-muted-foreground/60 outline-none focus:border-primary/50"
								/>
							</div>

							<div className="flex flex-wrap items-center justify-between gap-2">
								<div className="inline-flex items-center rounded-lg border border-border/70 bg-background p-0.5 text-[11.5px]">
									{(
										[
											{
												value: 'all_members',
												label: 'All members',
												Icon: Users,
											},
											{
												value: 'admins_only',
												label: 'Admins only',
												Icon: Lock,
											},
										] as const
									).map(({ value, label, Icon }) => (
										<button
											key={value}
											type="button"
											onClick={() => setVisibility(value)}
											className={cn(
												'inline-flex items-center gap-1 rounded-md px-2 py-1 cursor-pointer transition-colors',
												visibility === value
													? 'bg-primary-subtle text-primary font-medium'
													: 'text-muted-foreground hover:text-foreground',
											)}
										>
											<Icon className="h-3 w-3" />
											<span>{label}</span>
										</button>
									))}
								</div>

								<div className="flex items-center gap-2">
									<button
										type="button"
										onClick={() => setIsAdding(false)}
										disabled={isSubmitting}
										className="h-8 rounded-lg px-3 text-[12px] font-medium text-muted-foreground hover:bg-muted cursor-pointer"
									>
										Cancel
									</button>
									<button
										type="submit"
										disabled={isSubmitting || !name.trim()}
										className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-primary px-3 text-[12px] font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50 cursor-pointer"
									>
										{isSubmitting && (
											<Loader2 className="h-3 w-3 animate-spin" />
										)}
										<span>Create</span>
									</button>
								</div>
							</div>

							{error && (
								<p role="alert" className="text-[11.5px] text-destructive">
									{error}
								</p>
							)}
						</div>
					</motion.form>
				)}
			</AnimatePresence>
		</div>
	);
}
