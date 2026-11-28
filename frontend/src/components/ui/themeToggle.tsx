'use client';

import { Check, Monitor, Moon, Sun } from 'lucide-react';
import { Button } from '@/src/components/ui/button';
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuTrigger,
} from '@/src/components/ui/dropdown-menu';
import {
	THEME_OPTIONS,
	type ThemeMode,
} from '@/src/constants/theme.constants';
import { useThemePreference } from '@/src/hooks/useThemePreference';
import { cn } from '@/src/lib/utils';

const THEME_ICONS: Record<ThemeMode, typeof Sun> = {
	system: Monitor,
	light: Sun,
	dark: Moon,
};

interface ThemeToggleProps {
	className?: string;
	side?: 'top' | 'right' | 'bottom' | 'left';
}

export function ThemeToggle({ className, side = 'right' }: ThemeToggleProps) {
	const { mounted, themeMode, resolvedMode, setThemeMode } =
		useThemePreference();

	const ActiveIcon = mounted ? THEME_ICONS[themeMode] : Monitor;
	const activeOption = THEME_OPTIONS.find((opt) => opt.value === themeMode);
	const triggerLabel = mounted
		? `Theme: ${activeOption?.label ?? 'Follow system'}${
				themeMode === 'system' ? ` (${resolvedMode})` : ''
			}`
		: 'Theme';

	return (
		<DropdownMenu>
			<DropdownMenuTrigger asChild>
				<Button
					variant="ghost"
					size="icon-sm"
					title={triggerLabel}
					aria-label={triggerLabel}
					className={cn('h-8 w-8', className)}
				>
					<ActiveIcon className="h-4 w-4" />
					<span className="sr-only">Change appearance theme</span>
				</Button>
			</DropdownMenuTrigger>
			<DropdownMenuContent side={side} align="end" className="w-48">
				<DropdownMenuLabel className="text-[11px] font-medium text-muted-foreground">
					Appearance
				</DropdownMenuLabel>
				{THEME_OPTIONS.map((option) => {
					const Icon = THEME_ICONS[option.value];
					const isSelected = mounted && themeMode === option.value;
					return (
						<DropdownMenuItem
							key={option.value}
							onClick={() => setThemeMode(option.value)}
							className={cn(
								'flex items-center justify-between gap-2 cursor-pointer',
								isSelected && 'bg-primary-subtle text-primary',
							)}
						>
							<span className="flex items-center gap-2">
								<Icon className="h-3.5 w-3.5 shrink-0" />
								<span className="text-[12.5px] font-medium">
									{option.label}
								</span>
							</span>
							{isSelected && <Check className="h-3.5 w-3.5 shrink-0" />}
						</DropdownMenuItem>
					);
				})}
			</DropdownMenuContent>
		</DropdownMenu>
	);
}
