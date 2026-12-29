import { StyleSheet } from 'react-native';

import { render, screen } from '@testing-library/react-native';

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
