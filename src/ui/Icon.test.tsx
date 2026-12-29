import { StyleSheet } from 'react-native';

import { act, render, screen } from '@testing-library/react-native';
import { colorScheme } from 'nativewind';

import { Icon } from './Icon';
import { palettes } from './theme/tokens';

const styleOf = (testID: string) =>
	StyleSheet.flatten(screen.getByTestId(testID).props.style);

describe('Icon', () => {
	it('is drawn in ink, at the size of a button', async () => {
		await render(<Icon name="back" testID="icon" />);

		expect(styleOf('icon')).toMatchObject({
			color: palettes.light.ink,
			fontSize: 24,
		});
	});

	it('changes with the theme of the phone', async () => {
		await render(<Icon name="back" testID="icon" />);

		await act(() => colorScheme.set('dark'));

		expect(styleOf('icon')).toHaveProperty('color', palettes.dark.ink);
		await act(() => colorScheme.set('light'));
	});

	it('keeps the color that a navigator chose for it', async () => {
		await render(<Icon name="home" color="#123456" testID="icon" />);

		expect(styleOf('icon')).toHaveProperty('color', '#123456');
	});

	it('takes a size and a color of the theme', async () => {
		await render(
			<Icon name="sneaker" size={48} tone="ink-faint" testID="icon" />
		);

		expect(styleOf('icon')).toMatchObject({
			color: palettes.light['ink-faint'],
			fontSize: 48,
		});
	});
});
