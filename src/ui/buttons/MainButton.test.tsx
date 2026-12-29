import { Keyboard } from 'react-native';

import * as Haptics from 'expo-haptics';

import { fireEvent, render, screen } from '@testing-library/react-native';

import { MainButton } from './MainButton';

async function setup(isDisabled = false) {
	const onPress = jest.fn();
	await render(
		<MainButton content="Add" onPress={onPress} isDisabled={isDisabled} />
	);
	return { onPress, button: screen.getByRole('button', { name: 'Add' }) };
}

describe('MainButton', () => {
	beforeEach(() => jest.mocked(Haptics.impactAsync).mockClear());

	it('vibrates under the finger, and is pressed once it lifts', async () => {
		const { onPress, button } = await setup();

		await fireEvent(button, 'pressIn');
		expect(Haptics.impactAsync).toHaveBeenCalledTimes(1);
		expect(onPress).not.toHaveBeenCalled();

		await fireEvent.press(button);
		expect(onPress).toHaveBeenCalledTimes(1);
	});

	it('is not pressed by a finger that scrolls from it', async () => {
		const { onPress, button } = await setup();

		// A list takes the press back, but the touch still ends on the button.
		await fireEvent(button, 'touchEnd');

		expect(onPress).not.toHaveBeenCalled();
	});

	it('closes the keyboard, which may hide what the form answers', async () => {
		const dismiss = jest.spyOn(Keyboard, 'dismiss');
		const { button } = await setup();

		await fireEvent.press(button);

		expect(dismiss).toHaveBeenCalledTimes(1);
	});

	it('is pressed up to its edges', async () => {
		const { button } = await setup();

		expect(button.props.className).toContain('p-2');
	});

	it('fades while it waits', async () => {
		await setup(true);

		expect(screen.getByText('Add').props.className).toContain('opacity-50');
	});

	it('does nothing while it is disabled', async () => {
		const { onPress, button } = await setup(true);

		await fireEvent.press(button);

		expect(onPress).not.toHaveBeenCalled();
		expect(button).toBeDisabled();
	});
});
