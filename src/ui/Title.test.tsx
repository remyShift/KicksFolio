import { processColor } from 'react-native';

import { act, render, screen } from '@testing-library/react-native';
import { colorScheme } from 'nativewind';

import { palettes } from './theme/tokens';
import { Title } from './Title';

afterEach(() => act(() => colorScheme.set('light')));

describe('Title', () => {
	// They are drawn in black, which the dark background hides.
	it.each(['light', 'dark'] as const)(
		'draws the logo of a brand in the ink of the %s theme',
		async (theme) => {
			await act(() => colorScheme.set(theme));

			await render(<Title content="NIKE" logo={1} />);

			expect(screen.getByTestId('brand-logo').props.tintColor).toBe(
				processColor(palettes[theme].ink)
			);
		}
	);
});
