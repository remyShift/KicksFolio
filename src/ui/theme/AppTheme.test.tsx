import { StatusBar, Text } from 'react-native';

import { useTheme } from 'expo-router';

import { act, render, screen } from '@testing-library/react-native';
import { colorScheme } from 'nativewind';

import { AppTheme } from './AppTheme';
import { palettes } from './tokens';

// The setup file replaces it.
jest.unmock('expo-router');

jest.mock('expo-navigation-bar', () => ({
	NavigationBar: 'AndroidNavigationBar',
}));

afterEach(() => act(() => colorScheme.set('light')));

const TextColor = () => <Text>{String(useTheme().colors.text)}</Text>;

const navigationBarStyles = () =>
	screen
		.root!.parent!.queryAll(({ type }) => type === 'AndroidNavigationBar')
		.map(({ props }) => props.style);

describe('AppTheme', () => {
	it.each([
		['light', 'dark-content'],
		['dark', 'light-content'],
	] as const)(
		'gives the %s theme to the navigators and to the status bar',
		async (theme, barStyle) => {
			const pushed = jest.spyOn(StatusBar, 'pushStackEntry');
			await act(() => colorScheme.set(theme));

			await render(
				<AppTheme>
					<TextColor />
				</AppTheme>
			);

			expect(screen.getByText(palettes[theme].ink)).toBeOnTheScreen();
			expect(pushed).toHaveBeenLastCalledWith(
				expect.objectContaining({ barStyle })
			);
		}
	);

	it('draws the Android navigation buttons in the color that shows on the theme', async () => {
		await render(
			<AppTheme>
				<TextColor />
			</AppTheme>
		);
		expect(navigationBarStyles()).toEqual(['dark']);

		await act(() => colorScheme.set('dark'));

		expect(navigationBarStyles()).toEqual(['light']);
	});
});
