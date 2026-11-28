'use client';

import { useEffect, useState } from 'react';
import { useTheme } from 'next-themes';
import {
	DEFAULT_THEME_MODE,
	isThemeMode,
	type ThemeMode,
} from '@/src/constants/theme.constants';

export interface ThemePreferenceState {
	mounted: boolean;
	themeMode: ThemeMode;
	resolvedMode: 'light' | 'dark';
	setThemeMode: (mode: ThemeMode) => void;
}

/**
 * Hydration-safe wrapper around next-themes supporting Follow system, Light, and Dark modes.
 */
export function useThemePreference(): ThemePreferenceState {
	const { theme, resolvedTheme, setTheme } = useTheme();
	const [mounted, setMounted] = useState(false);

	useEffect(() => {
		setMounted(true);
	}, []);

	const themeMode: ThemeMode =
		mounted && isThemeMode(theme) ? theme : DEFAULT_THEME_MODE;
	const resolvedMode: 'light' | 'dark' =
		mounted && resolvedTheme === 'dark' ? 'dark' : 'light';

	return {
		mounted,
		themeMode,
		resolvedMode,
		setThemeMode: (mode: ThemeMode) => setTheme(mode),
	};
}
