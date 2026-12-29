import type { ReactNode } from 'react';

import { Pressable, useWindowDimensions, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
	useAnimatedStyle,
	useSharedValue,
	withTiming,
} from 'react-native-reanimated';

import { useColors } from '@/ui/theme/use-colors';

import { follow, staysOpen } from './swipe';

const ACTION_WIDTH = 80;
const ACTION_GAP = 8;
const DURATION = 250;
/** The first way the finger goes this far decides: it swipes, or scrolls the list. */
const MIN_MOVE = 10;

type SwipeableRowProps = {
	/** Number of buttons behind the row, which sets how far it opens. */
	actionCount: number;
	renderActions: (close: () => void) => ReactNode;
	onPress: () => void;
	children: ReactNode;
};

export function SwipeableRow({
	actionCount,
	renderActions,
	onPress,
	children,
}: SwipeableRowProps) {
	const colors = useColors();
	const { width } = useWindowDimensions();
	const openWidth =
		actionCount * ACTION_WIDTH + (actionCount - 1) * ACTION_GAP;
	const translateX = useSharedValue(0);
	/** Where the finger found it: closed, or already open. */
	const start = useSharedValue(0);

	const swipe = Gesture.Pan()
		.activeOffsetX([-MIN_MOVE, MIN_MOVE])
		.failOffsetY([-MIN_MOVE, MIN_MOVE])
		.onBegin(() => {
			start.set(translateX.get());
		})
		.onUpdate(({ translationX }) => {
			translateX.set(follow(start.get(), translationX, openWidth));
		})
		.onEnd(({ velocityX }) => {
			const opens = staysOpen(translateX.get(), velocityX, openWidth);
			translateX.set(
				withTiming(opens ? -openWidth : 0, { duration: DURATION })
			);
		});

	const close = () => translateX.set(withTiming(0, { duration: DURATION }));
	const press = () => (translateX.get() < 0 ? close() : onPress());

	const style = useAnimatedStyle(() => ({
		transform: [{ translateX: translateX.get() }],
	}));

	return (
		// No flex here: in a list, a flexible row drops to a height of 0 as soon as
		// the header changes size.
		<View className="relative overflow-hidden" style={{ width }}>
			{renderActions(close)}
			<GestureDetector gesture={swipe}>
				<Animated.View
					style={[{ width, backgroundColor: colors.surface }, style]}
				>
					<Pressable onPress={press} accessibilityRole="button">
						{children}
					</Pressable>
				</Animated.View>
			</GestureDetector>
		</View>
	);
}
