import { type ReactNode, useEffect } from 'react';

import { Modal, Pressable, useWindowDimensions, View } from 'react-native';
import {
	Gesture,
	GestureDetector,
	GestureHandlerRootView,
} from 'react-native-gesture-handler';
import Animated, {
	Extrapolation,
	interpolate,
	useAnimatedStyle,
	useSharedValue,
	withSequence,
	withSpring,
	withTiming,
} from 'react-native-reanimated';
import Toast from 'react-native-toast-message';
import { scheduleOnRN } from 'react-native-worklets';

import { toastConfig } from './toast-config';

const SPRING = { damping: 20, stiffness: 300, mass: 0.8 };
/** Points per second. */
const FLICK = 800;
/** Above the handle, not seen: a finger needs more room than what it shows. */
const GRIP = 22;

type BottomSheetProps = {
	isOpen: boolean;
	/** Called once the sheet is down. */
	onClose: () => void;
	/** The part of the screen that it covers, up to 1. */
	coverage: number;
	children: ReactNode;
};

/**
 * Slides over the screen. Pulling its handle down or pressing around it closes
 * it. Its content keeps its own gestures, which Android would give to the sheet.
 */
export function BottomSheet({
	isOpen,
	onClose,
	coverage,
	children,
}: BottomSheetProps) {
	const height = useWindowDimensions().height * coverage + GRIP;
	const translateY = useSharedValue(height);

	useEffect(() => {
		if (!isOpen) return;
		translateY.set(
			withSequence(
				withTiming(height, { duration: 0 }),
				withTiming(0, { duration: 300 })
			)
		);
	}, [isOpen, height, translateY]);

	const slideDown = () => {
		'worklet';
		translateY.set(
			withTiming(height, { duration: 200 }, (isFinished) => {
				if (isFinished) scheduleOnRN(onClose);
			})
		);
	};

	const pan = Gesture.Pan()
		.onUpdate(({ translationY }) => {
			translateY.set(Math.max(0, translationY));
		})
		.onEnd(({ translationY, velocityY }) => {
			if (translationY > height * 0.25 || velocityY > FLICK) slideDown();
			else translateY.set(withSpring(0, SPRING));
		});

	const sheetStyle = useAnimatedStyle(() => ({
		transform: [{ translateY: translateY.get() }],
	}));
	const shadeStyle = useAnimatedStyle(() => ({
		opacity: interpolate(
			translateY.get(),
			[0, height],
			[0.5, 0],
			Extrapolation.CLAMP
		),
	}));

	return (
		<Modal
			animationType="fade"
			transparent={true}
			visible={isOpen}
			onRequestClose={slideDown}
			statusBarTranslucent={true}
		>
			<GestureHandlerRootView className="flex-1">
				<Animated.View className="flex-1 bg-overlay" style={shadeStyle}>
					<Pressable
						className="flex-1"
						onPress={slideDown}
						testID="around-sheet"
					/>
				</Animated.View>

				<Animated.View
					className="absolute bottom-0 left-0 right-0"
					style={[sheetStyle, { height }]}
				>
					<GestureDetector gesture={pan}>
						<Animated.View
							className="w-full items-center pb-2"
							style={{ paddingTop: GRIP + 10 }}
						>
							<View className="w-24 h-1 bg-fill-strong rounded-full" />
						</Animated.View>
					</GestureDetector>
					<View className="flex-1 bg-background rounded-t-3xl px-4 py-3">
						{children}
					</View>
				</Animated.View>

				{/* The one of the app is under the sheet. */}
				{isOpen && <Toast topOffset={60} config={toastConfig} />}
			</GestureHandlerRootView>
		</Modal>
	);
}
