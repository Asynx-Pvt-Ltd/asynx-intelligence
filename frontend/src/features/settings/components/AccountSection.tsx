'use client';

import { useClerk, useOrganization, useUser } from '@clerk/nextjs';
import { motion } from 'framer-motion';
import { cn } from '@/src/lib/utils';
import { Card, Row, SectionHeader } from './SettingsPrimitives';

export default function AccountSection() {
	const { user } = useUser();
	const { openUserProfile } = useClerk();
	const { organization } = useOrganization();

	return (
		<section>
			<SectionHeader
				title="General"
				description="Profile details, email address, and active organization"
			/>
			<Card>
				<div className="flex items-center gap-4 px-5 py-4 border-b border-border/60 last:border-0">
					{user?.imageUrl ? (
						// eslint-disable-next-line @next/next/no-img-element
						<img
							src={user.imageUrl}
							alt={user.fullName ?? ''}
							className="h-10 w-10 rounded-full ring-1 ring-border/70"
						/>
					) : (
						<div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm font-semibold">
							{user?.firstName?.[0] ?? '?'}
						</div>
					)}
					<div className="min-w-0 flex-1">
						<p className="text-[14px] font-semibold text-foreground truncate">
							{user?.fullName ?? '—'}
						</p>
						<p className="text-[12px] text-muted-foreground/80 truncate">
							{user?.primaryEmailAddress?.emailAddress ?? '—'}
						</p>
					</div>
					<motion.button
						type="button"
						whileTap={{ scale: 0.97 }}
						onClick={() => openUserProfile()}
						className={cn(
							'inline-flex items-center rounded-lg px-3 py-1.5 cursor-pointer',
							'border border-border/70 bg-background/80 text-[12px] font-medium text-foreground',
							'hover:border-primary/40 hover:text-primary transition-colors duration-150',
						)}
					>
						Manage
					</motion.button>
				</div>

				{organization && (
					<Row label="Organization" border={false}>
						<span className="text-[13px] font-medium text-muted-foreground">
							{organization.name}
						</span>
					</Row>
				)}
			</Card>
		</section>
	);
}
