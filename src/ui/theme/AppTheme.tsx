import type { ReactNode } from 'react';

import { StatusBar } from 'react-native';

import { NavigationBar } from 'expo-navigation-bar';
import { ThemeProvider } from 'expo-router';

import { useNavigationTheme } from './navigation-theme';

/** What the classes cannot color: the navigators and the bars of the system. */
export function AppTheme({ children }: { children: ReactNode }) {
	const theme = useNavigationTheme();

	return (
		<ThemeProvider value={theme}>
			<StatusBar
				barStyle={theme.dark ? 'light-content' : 'dark-content'}
			/>
			<NavigationBar style={theme.dark ? 'light' : 'dark'} />
			{children}
		</ThemeProvider>
	);
}
