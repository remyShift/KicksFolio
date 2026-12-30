import { StyleSheet } from 'react-native';

import {
	isHiddenFromAccessibility,
	render,
	screen,
} from '@testing-library/react-native';

import { palettes } from '../theme/tokens';
import Toggle from '../Toggle';
import SettingsMenuItem from './SettingsMenuItem';

const { light } = palettes;

/** The color of each icon: the one of the item, then the arrow. */
const iconColors = () =>
	screen
		.root!.queryAll(({ props }) => props.allowFontScaling === false)
		.map(({ props }) => StyleSheet.flatten(props.style).color);

type Element = NonNullable<typeof screen.root>;

/** On iOS, every text is accessible unless it says otherwise. */
const isAccessible = ({ type, props }: Element) =>
	props.accessible ?? type === 'Text';

const isInsideAnother = ({ parent }: Element): boolean =>
	parent !== null && (isAccessible(parent) || isInsideAnother(parent));

/**
 * What VoiceOver stops on: an accessible element hides the ones inside it, which
 * `getByRole` does not know.
 */
const stops = () =>
	screen
		.root!.parent!.queryAll(isAccessible)
		.filter((element) => !isInsideAnother(element))
		.filter((element) => !isHiddenFromAccessibility(element))
		.map(({ props }) => props.accessibilityLabel ?? props.testID);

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

	it('is the switch alone for a screen reader when a row has one', async () => {
		await render(
			<SettingsMenuItem
				icon="size"
				label="Size unit"
				rightElement={
					<Toggle
						label="Size unit"
						leftValue="US"
						rightValue="EU"
						currentValue="US"
						onToggle={jest.fn()}
					/>
				}
			/>
		);

		expect(stops()).toEqual(['Size unit']);
	});

	it('is one stop for a screen reader when the row itself is pressed', async () => {
		await render(
			<SettingsMenuItem
				icon="mail"
				label="Contact"
				onPress={jest.fn()}
				testID="contact"
			/>
		);

		expect(stops()).toEqual(['drawer-button-contact']);
	});
});
