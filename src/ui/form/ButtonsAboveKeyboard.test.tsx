import { StyleSheet, Text } from 'react-native';

import { render, screen } from '@testing-library/react-native';

import { ButtonsAboveKeyboard } from './ButtonsAboveKeyboard';

/** What iOS puts over its number keyboard to hold "Next". */
const KEYBOARD_BAR_HEIGHT = 48;

describe('ButtonsAboveKeyboard', () => {
	it('hides the form behind the see-through bar of the number keyboard', async () => {
		await render(
			<ButtonsAboveKeyboard>
				<Text>Save</Text>
			</ButtonsAboveKeyboard>
		);

		const { bottom, height } = StyleSheet.flatten(
			screen.getByTestId('behind-keyboard-bar').props.style
		);
		expect(height).toBeGreaterThanOrEqual(KEYBOARD_BAR_HEIGHT);
		// All of it is under the buttons and their margin.
		expect(bottom).toBe(-Number(height));
	});
});
