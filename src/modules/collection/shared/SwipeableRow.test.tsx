import { Text } from 'react-native';
import { Gesture } from 'react-native-gesture-handler';

import { fireEvent, render, screen } from '@testing-library/react-native';

import { SwipeableRow } from './SwipeableRow';

type Swipe = { translationX: number; velocityX: number };

/** The setup file has no gesture: this one is made by hand. */
async function setup() {
	const onPress = jest.fn();
	let move: (swipe: Swipe) => void = () => {};
	let end = move;
	const pan = Object.assign(Gesture.Pan(), {
		onUpdate(callback: typeof move) {
			move = callback;
			return pan;
		},
		onEnd(callback: typeof end) {
			end = callback;
			return pan;
		},
	});
	const activeOffsetX = jest.spyOn(pan, 'activeOffsetX');
	jest.spyOn(Gesture, 'Pan').mockReturnValue(pan);

	await render(
		<SwipeableRow
			actionCount={1}
			renderActions={() => null}
			onPress={onPress}
		>
			<Text>Samba OG</Text>
		</SwipeableRow>
	);
	return {
		onPress,
		/** How far a finger goes, each way, before it swipes and no longer presses. */
		swipesFrom: () => activeOffsetX.mock.lastCall?.[0],
		swipeLeft: () => {
			const swipe = { translationX: -80, velocityX: 0 };
			move(swipe);
			end(swipe);
		},
		press: () =>
			fireEvent.press(screen.getByRole('button', { name: 'Samba OG' })),
	};
}

describe('SwipeableRow', () => {
	afterEach(() => jest.restoreAllMocks());

	it('is pressed like a button', async () => {
		const { onPress, press } = await setup();

		await press();

		expect(onPress).toHaveBeenCalledTimes(1);
	});

	it('takes a short swipe for a swipe, not for a press', async () => {
		const { swipesFrom } = await setup();

		expect(swipesFrom()).toEqual([-10, 10]);
	});

	it('only closes when it is pressed while its buttons show', async () => {
		const { onPress, swipeLeft, press } = await setup();
		swipeLeft();

		await press();
		expect(onPress).not.toHaveBeenCalled();

		await press();
		expect(onPress).toHaveBeenCalledTimes(1);
	});
});
