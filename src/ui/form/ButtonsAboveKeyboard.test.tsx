import { StyleSheet, Text } from 'react-native';

import { render, screen } from '@testing-library/react-native';

import { ButtonsAboveKeyboard } from './ButtonsAboveKeyboard';

/** The one of an iPhone Air with its suggestions, in points. */
const TALL_KEYBOARD = 347;

describe('ButtonsAboveKeyboard', () => {
	it('hides the form under the buttons until the keyboard arrives', async () => {
		await render(
			<ButtonsAboveKeyboard>
				<Text>Save</Text>
			</ButtonsAboveKeyboard>
		);

		const { bottom, height } = StyleSheet.flatten(
			screen.getByTestId('under-buttons').props.style
		);
		expect(height).toBeGreaterThanOrEqual(TALL_KEYBOARD);
		expect(bottom).toBe(-Number(height));
	});
});
