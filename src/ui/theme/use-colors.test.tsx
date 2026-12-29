import { act, renderHook } from '@testing-library/react-native';
import { colorScheme } from 'nativewind';

import { useNavigationTheme } from './navigation-theme';
import { palettes } from './tokens';
import { useColors } from './use-colors';

afterEach(() => act(() => colorScheme.set('light')));

describe('useColors', () => {
	it('follows the theme of the phone, as the classes do', async () => {
		const { result } = await renderHook(useColors);
		expect(result.current).toBe(palettes.light);

		await act(() => colorScheme.set('dark'));

		expect(result.current).toBe(palettes.dark);
	});
});

describe('useNavigationTheme', () => {
	it('gives the navigators the colors of the theme', async () => {
		const { result } = await renderHook(useNavigationTheme);
		expect(result.current).toMatchObject({
			dark: false,
			colors: { card: palettes.light.surface, text: palettes.light.ink },
		});

		await act(() => colorScheme.set('dark'));

		expect(result.current).toMatchObject({
			dark: true,
			colors: { card: palettes.dark.surface, text: palettes.dark.ink },
		});
	});
});
