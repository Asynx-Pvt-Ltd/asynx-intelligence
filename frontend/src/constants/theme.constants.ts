export type ThemeMode = 'system' | 'light' | 'dark';

export interface ThemeOption {
	value: ThemeMode;
	label: string;
	shortLabel: string;
	description: string;
}

export const DEFAULT_THEME_MODE: ThemeMode = 'system';

export const THEME_OPTIONS: readonly ThemeOption[] = [
	{
		value: 'system',
		label: 'Follow system',
		shortLabel: 'System',
		description: 'Match your device appearance automatically',
	},
	{
		value: 'light',
		label: 'Light',
		shortLabel: 'Light',
		description: 'Warm alabaster workspace surface',
	},
	{
		value: 'dark',
		label: 'Dark',
		shortLabel: 'Dark',
		description: 'Deep obsidian low-glare surface',
	},
] as const;

export function isThemeMode(value: string | undefined): value is ThemeMode {
	return value === 'system' || value === 'light' || value === 'dark';
}
