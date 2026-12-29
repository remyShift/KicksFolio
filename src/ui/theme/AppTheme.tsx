import type { ReactNode } from 'react';

import { StatusBar } from 'react-native';

import { ThemeProvider } from 'expo-router';

import { useNavigationTheme } from './navigation-theme';

/** What the classes cannot color: the navigators and the status bar. */
export function AppTheme({ children }: { children: ReactNode }) {
	const theme = useNavigationTheme();

	return (
		<ThemeProvider value={theme}>
			<StatusBar
				barStyle={theme.dark ? 'light-content' : 'dark-content'}
			/>
			{children}
		</ThemeProvider>
	);
}
