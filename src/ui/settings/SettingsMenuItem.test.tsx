import { StyleSheet } from 'react-native';

import { render, screen } from '@testing-library/react-native';

import { palettes } from '../theme/tokens';
import SettingsMenuItem from './SettingsMenuItem';

const { light } = palettes;

/** The color of each icon: the one of the item, then the arrow. */
const iconColors = () =>
	screen
		.root!.queryAll(({ props }) => props.allowFontScaling === false)
		.map(({ props }) => StyleSheet.flatten(props.style).color);

describe('SettingsMenuItem', () => {
	it('shows a text in ink next to a lighter icon', async () => {
		await render(<SettingsMenuItem icon="mail" label="Contact" />);

		expect(screen.getByText('Contact').props.className).toContain(
			'text-ink'
		);
		expect(iconColors()).toEqual([light['ink-muted'], light.ink]);
	});

	it('gives its tone to the text and to the icon', async () => {
		await render(
			<SettingsMenuItem
				icon="delete-account"
				label="Delete"
				tone="danger-ink"
			/>
		);

		expect(screen.getByText('Delete').props.className).toContain(
			'text-danger-ink'
		);
		expect(iconColors()).toEqual([light['danger-ink'], light.ink]);
	});
});
