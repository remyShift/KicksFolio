import { type ReactNode, useCallback, useEffect, useMemo } from 'react';

import { Dimensions } from 'react-native';
import { View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
	runOnJS,
	useAnimatedStyle,
	useSharedValue,
	withTiming,
} from 'react-native-reanimated';

import { useSwipeOptimization } from '@/components/screens/app/profile/hooks/useSwipeOptimization';

const { width: screenWidth } = Dimensions.get('window');
const BUTTON_WIDTH = 80;
const BUTTON_GAP = 8;
const SWIPE_ANIMATION_DURATION = 250;
const VERTICAL_SCROLL_THRESHOLD = 30;

interface SwipeableRowProps {
	id: string;
	/** Number of buttons behind the row, which sets how far it opens. */
	actionCount: number;
	renderActions: (closeRow: () => void) => ReactNode;
	onCloseRow?: () => void;
	children: ReactNode;
}

export default function SwipeableRow({
	id,
	actionCount,
	renderActions,
	onCloseRow,
	children,
}: SwipeableRowProps) {
	const { isRowOpen, setOpenRow, closeRow } = useSwipeOptimization();

	const translateX = useSharedValue(0);
	const isOpen = useMemo(() => isRowOpen(id), [isRowOpen, id]);

	const maxOpenWidth = useMemo(() => {
		return actionCount * BUTTON_WIDTH + (actionCount - 1) * BUTTON_GAP;
	}, [actionCount]);

	const panGesture = useMemo(() => {
		return Gesture.Pan()
			.activeOffsetX([-(maxOpenWidth / 3), maxOpenWidth / 3])
			.failOffsetY([
				-VERTICAL_SCROLL_THRESHOLD,
				VERTICAL_SCROLL_THRESHOLD,
			])
			.onUpdate((event) => {
				const { translationX } = event;

				const newTranslateX = Math.min(
					0,
					Math.max(-maxOpenWidth, translationX)
				);
				translateX.value = newTranslateX;
			})
			.onEnd((event) => {
				const { translationX, velocityX } = event;

				const shouldOpen =
					translationX < -(maxOpenWidth / 2) || velocityX < -500;

				if (shouldOpen) {
					translateX.value = withTiming(-maxOpenWidth, {
						duration: SWIPE_ANIMATION_DURATION,
						easing: (t) => Math.pow(t, 0.8),
					});
					runOnJS(setOpenRow)(id);
				} else {
					translateX.value = withTiming(0, {
						duration: SWIPE_ANIMATION_DURATION,
						easing: (t) => Math.pow(t, 0.8),
					});
					runOnJS(closeRow)(id);
				}
			});
	}, [translateX, setOpenRow, closeRow, id, maxOpenWidth]);

	useEffect(() => {
		if (!isOpen) {
			translateX.value = withTiming(0, {
				duration: SWIPE_ANIMATION_DURATION,
			});
		}
	}, [isOpen, translateX]);

	const handleSwipeClose = useCallback(() => {
		translateX.value = withTiming(
			0,
			{
				duration: SWIPE_ANIMATION_DURATION,
			},
			(finished) => {
				if (finished) {
					runOnJS(closeRow)(id);
					if (onCloseRow) {
						runOnJS(onCloseRow)();
					}
				}
			}
		);
	}, [translateX, closeRow, id, onCloseRow]);

	const animatedStyle = useAnimatedStyle(() => ({
		transform: [{ translateX: translateX.value }],
	}));

	return (
		<View
			className="flex-1 relative overflow-hidden"
			style={{ width: screenWidth }}
		>
			{renderActions(handleSwipeClose)}
			<GestureDetector gesture={panGesture}>
				<Animated.View
					className="flex-1"
					style={[
						{
							width: screenWidth,
							backgroundColor: '#ffffff',
							flex: 1,
						},
						animatedStyle,
					]}
				>
					<View
						className="flex-1 bg-white"
						style={{ backgroundColor: '#ffffff', flex: 1 }}
					>
						{children}
					</View>
				</Animated.View>
			</GestureDetector>
		</View>
	);
}
