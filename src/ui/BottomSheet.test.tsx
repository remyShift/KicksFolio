import { StyleSheet, Text, useWindowDimensions } from 'react-native';
import { Gesture } from 'react-native-gesture-handler';

import {
	act,
	fireEvent,
	render,
	renderHook,
	screen,
} from '@testing-library/react-native';

import { BottomSheet } from './BottomSheet';

const sheetStyle = () =>
	StyleSheet.flatten(screen.getByTestId('sheet').props.style);

const show = (coverage?: number) =>
	act(async () => {
		await render(
			<BottomSheet isOpen onClose={jest.fn()} coverage={coverage}>
				<Text>Continue with Email</Text>
			</BottomSheet>
		);
	});

const screenHeight = async () =>
	(await renderHook(() => useWindowDimensions())).result.current.height;

describe('BottomSheet', () => {
	it('should be as tall as its content, without going past the screen', async () => {
		await show();

		expect(sheetStyle().height).toBeUndefined();
		expect(sheetStyle().maxHeight).toBeLessThan(await screenHeight());
	});

	it('should scroll a content taller than the screen', async () => {
		await show();

		expect(screen.getByTestId('sheet-scroll')).toContainElement(
			screen.getByText('Continue with Email')
		);
	});

	// Otherwise it would stay up, for who was told that it closes.
	it('should no longer be held by its handle once it goes down', async () => {
		let letGo: (pull: {
			translationY: number;
			velocityY: number;
		}) => void = () => {};
		const pan = Object.assign(Gesture.Pan(), {
			onEnd(callback: typeof letGo) {
				letGo = callback;
				return pan;
			},
		});
		jest.spyOn(Gesture, 'Pan').mockReturnValue(pan);
		const onClosing = jest.fn();
		await render(
			<BottomSheet isOpen onClose={jest.fn()} onClosing={onClosing}>
				<Text>Share</Text>
			</BottomSheet>
		);
		await fireEvent.press(screen.getByTestId('around-sheet'));
		expect(onClosing).toHaveBeenCalledTimes(1);

		await act(async () => letGo({ translationY: 5000, velocityY: 0 }));

		expect(onClosing).toHaveBeenCalledTimes(1);
		jest.restoreAllMocks();
	});

	it('should cover the part of the screen it is asked to, and leave the scroll to its content', async () => {
		await show(0.8);

		expect(sheetStyle().height).toBeGreaterThanOrEqual(
			(await screenHeight()) * 0.8
		);
		expect(screen.queryByTestId('sheet-scroll')).not.toBeOnTheScreen();
	});
});
