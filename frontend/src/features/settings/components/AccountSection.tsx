'use client';

import { useClerk, useOrganization, useUser } from '@clerk/nextjs';
import { cn } from '@/src/lib/utils';
import { Card, Row, SectionHeader } from './SettingsPrimitives';

export default function AccountSection() {
	const { user } = useUser();
	const { openUserProfile } = useClerk();
	const { organization } = useOrganization();

	return (
		<section>
			<SectionHeader
				title="Account"
				description="Your profile and organization details"
			/>
			<Card>
				<div className="flex items-center gap-4 px-5 py-4 border-b border-border">
					{user?.imageUrl ? (
						// eslint-disable-next-line @next/next/no-img-element
						<img
							src={user.imageUrl}
							alt={user.fullName ?? ''}
							className="h-10 w-10 rounded-full ring-1 ring-border"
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
						<p className="text-[12px] text-muted-foreground truncate">
							{user?.primaryEmailAddress?.emailAddress ?? '—'}
						</p>
					</div>
					<button
						type="button"
						onClick={() => openUserProfile()}
						className={cn(
							'inline-flex items-center rounded-lg px-3 py-1.5 cursor-pointer',
							'border border-border bg-background text-[12px] font-medium text-foreground',
							'hover:border-primary-border hover:text-primary transition-colors duration-150',
						)}
					>
						Manage
					</button>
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
