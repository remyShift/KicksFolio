import { DefaultTheme } from 'expo-router';

import { useColorScheme } from 'nativewind';

import { useColors } from './use-colors';

/** For what the navigators draw themselves: the tab bar, and behind a screen. */
export function useNavigationTheme(): typeof DefaultTheme {
	const colors = useColors();

	return {
		...DefaultTheme,
		dark: useColorScheme().colorScheme === 'dark',
		colors: {
			primary: colors.primary,
			background: colors.background,
			card: colors.surface,
			text: colors.ink,
			border: colors.line,
			notification: colors.danger,
		},
	};
}
