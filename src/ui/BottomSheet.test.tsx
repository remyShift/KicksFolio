import { Platform, StyleSheet, Text, useWindowDimensions } from 'react-native';
import { Gesture } from 'react-native-gesture-handler';

import {
	act,
	fireEvent,
	render,
	renderHook,
	screen,
	waitFor,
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

	describe('pulled by its handle', () => {
		type Pull = { translationY: number; velocityY: number };
		const FAR = { translationY: 5000, velocityY: 0 };

		afterEach(() => jest.restoreAllMocks());

		async function showToPull(
			props: Partial<Parameters<typeof BottomSheet>[0]> = {}
		) {
			let letGo: (pull: Pull) => void = () => {};
			const pan = Object.assign(Gesture.Pan(), {
				onEnd(callback: typeof letGo) {
					letGo = callback;
					return pan;
				},
			});
			jest.spyOn(Gesture, 'Pan').mockReturnValue(pan);
			const onClose = jest.fn();
			const onClosing = jest.fn();
			await render(
				<BottomSheet
					isOpen
					onClose={onClose}
					onClosing={onClosing}
					{...props}
				>
					<Text>Share</Text>
				</BottomSheet>
			);
			const pull = (how: Pull) => act(async () => letGo(how));
			return { pull, onClose, onClosing };
		}

		it.each([
			['far', FAR],
			['fast', { translationY: 1, velocityY: 2000 }],
		])('should close when it is pulled %s', async (_, how) => {
			const { pull, onClose } = await showToPull();

			await pull(how);

			await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
		});

		it('should stay up when it is hardly pulled', async () => {
			const { pull, onClosing } = await showToPull();

			await pull({ translationY: 1, velocityY: 0 });

			expect(onClosing).not.toHaveBeenCalled();
		});

		it('should ask before it closes on something to lose', async () => {
			const askToClose = jest.fn();
			const { pull, onClosing } = await showToPull({ askToClose });

			await pull(FAR);
			expect(askToClose).toHaveBeenCalledTimes(1);
			expect(onClosing).not.toHaveBeenCalled();

			await act(async () => askToClose.mock.lastCall[0]());
			expect(onClosing).toHaveBeenCalledTimes(1);
		});

		// Otherwise it would stay up, for who was told that it closes.
		it('should no longer be held once it goes down', async () => {
			const { pull, onClosing } = await showToPull();
			await fireEvent.press(screen.getByTestId('around-sheet'));
			expect(onClosing).toHaveBeenCalledTimes(1);

			await pull(FAR);

			expect(onClosing).toHaveBeenCalledTimes(1);
		});
	});

	// The window takes every press until it is gone, which a fade delays.
	describe('its window', () => {
		const animation = () =>
			screen.getByTestId('sheet-window').props.animationType;
		const sheet = (isOpen: boolean) => (
			<BottomSheet isOpen={isOpen} onClose={jest.fn()}>
				<Text>Share</Text>
			</BottomSheet>
		);

		afterEach(() => jest.restoreAllMocks());

		it('should fade with a sheet that is still up', async () => {
			await render(sheet(true));

			expect(animation()).toBe('fade');
		});

		it('should leave at once under a sheet that went down', async () => {
			await render(sheet(true));

			await fireEvent.press(screen.getByTestId('around-sheet'));

			expect(animation()).toBe('none');
		});

		// It would open another window there, over the sheet that goes down.
		it('should keep its fade on Android', async () => {
			jest.replaceProperty(Platform, 'OS', 'android');
			await render(sheet(true));

			await fireEvent.press(screen.getByTestId('around-sheet'));

			expect(animation()).toBe('fade');
		});

		it('should fade again at the next opening', async () => {
			const { rerender } = await render(sheet(true));
			await fireEvent.press(screen.getByTestId('around-sheet'));
			await rerender(sheet(false));

			await rerender(sheet(true));

			expect(animation()).toBe('fade');
		});
	});

	it('should cover the part of the screen it is asked to, and leave the scroll to its content', async () => {
		await show(0.8);

		expect(sheetStyle().height).toBeGreaterThanOrEqual(
			(await screenHeight()) * 0.8
		);
		expect(screen.queryByTestId('sheet-scroll')).not.toBeOnTheScreen();
	});
});
