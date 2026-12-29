import { DeviceEventEmitter, TextInput } from 'react-native';

import { act, fireEvent, render, screen } from '@testing-library/react-native';

import {
	assureFocusedInputVisible,
	KeyboardAwareScrollView,
	scrollTo,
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
const scroll = (event = 'scroll', y = 10) =>
	fireEvent(screen.getByTestId('form'), event, {
		nativeEvent: { contentOffset: { y } },
	});
/** Jest has no layout: says how far down the form the focused field starts. */
const placeFieldAt = (top: number) =>
	jest.spyOn(TextInput.State, 'currentlyFocusedInput').mockReturnValue({
		measureLayout: (
			_: unknown,
			onMeasured: (x: number, y: number) => void
		) => onMeasured(0, top),
	} as never);

beforeEach(async () => {
	jest.useFakeTimers();
	assureFocusedInputVisible.mockClear();
	scrollTo.mockClear();
	await render(<Form />);
});

afterEach(() => {
	jest.useRealTimers();
	jest.restoreAllMocks();
});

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

	it('brings back a field that a scroll too far cut at the top', async () => {
		placeFieldAt(300);
		await focusField();
		await scroll('scroll', 320);

		await after(400);

		expect(scrollTo).toHaveBeenCalledWith({ y: 270 });
		expect(assureFocusedInputVisible).not.toHaveBeenCalled();
	});

	it('leaves the top of the form alone for a field that is whole', async () => {
		placeFieldAt(300);
		await focusField();
		await scroll('scroll', 290);

		await after(400);

		expect(scrollTo).not.toHaveBeenCalled();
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
