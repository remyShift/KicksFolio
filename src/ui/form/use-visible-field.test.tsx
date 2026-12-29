import { DeviceEventEmitter, TextInput } from 'react-native';

import { act, fireEvent, render, screen } from '@testing-library/react-native';

import {
	assureFocusedInputVisible,
	KeyboardAwareScrollView,
} from '@/__tests__/support/KeyboardAwareScrollView';

import { useVisibleField } from './use-visible-field';

function Form() {
	const { showField, scrollProps } = useVisibleField();
	return (
		<KeyboardAwareScrollView {...scrollProps} testID="form">
			<TextInput testID="field" onFocus={showField} />
		</KeyboardAwareScrollView>
	);
}

const focusField = () => fireEvent(screen.getByTestId('field'), 'focus');
const after = (milliseconds: number) =>
	act(async () => jest.advanceTimersByTime(milliseconds));
const scroll = (event = 'scroll') =>
	fireEvent(screen.getByTestId('form'), event, {
		nativeEvent: { contentOffset: { y: 10 } },
	});

beforeEach(async () => {
	jest.useFakeTimers();
	assureFocusedInputVisible.mockClear();
	await render(<Form />);
});

afterEach(() => jest.useRealTimers());

describe('useVisibleField', () => {
	it('shows the field when nothing moves', async () => {
		await focusField();

		await after(399);
		expect(assureFocusedInputVisible).not.toHaveBeenCalled();
		await after(1);
		expect(assureFocusedInputVisible).toHaveBeenCalledTimes(1);
	});

	it('waits for the end of a scroll', async () => {
		await focusField();
		for (let moves = 0; moves < 6; moves++) {
			await after(100);
			await scroll();
		}
		expect(assureFocusedInputVisible).not.toHaveBeenCalled();

		await after(150);

		expect(assureFocusedInputVisible).toHaveBeenCalledTimes(1);
	});

	it('waits for a slow keyboard', async () => {
		await focusField();
		await after(350);
		DeviceEventEmitter.emit('keyboardDidShow');

		await after(100);
		expect(assureFocusedInputVisible).not.toHaveBeenCalled();
		await after(50);
		expect(assureFocusedInputVisible).toHaveBeenCalledTimes(1);
	});

	it('leaves the owner scroll away from the field', async () => {
		await focusField();
		await scroll('scrollBeginDrag');
		await scroll();

		await after(1000);

		expect(assureFocusedInputVisible).not.toHaveBeenCalled();
	});

	it('does nothing for a scroll without a new field', async () => {
		await scroll();

		await after(1000);

		expect(assureFocusedInputVisible).not.toHaveBeenCalled();
	});
});
