import { type ReactNode, useEffect, useState } from 'react';

import {
	Modal,
	Platform,
	Pressable,
	ScrollView,
	useWindowDimensions,
	View,
} from 'react-native';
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
import { scheduleOnRN } from 'react-native-worklets';

import { AppToast } from './AppToast';

const SPRING = { damping: 20, stiffness: 300, mass: 0.8 };
/** Points per second. */
const FLICK = 800;
/** The part of its height to pull it by before it closes. */
const PULLED_DOWN = 0.25;
/** Above the handle, not seen: a finger needs more room than what it shows. */
const GRIP = 22;
/** What a sheet as tall as its content covers at most. */
const MOST = 0.9;

type BottomSheetProps = {
	isOpen: boolean;
	/** Called once the sheet is down. */
	onClose: () => void;
	/** Given when closing would lose something: the sheet stays up until it calls `close`. */
	askToClose?: (close: () => void) => void;
	/** Called when it starts to go down. */
	onClosing?: () => void;
	/**
	 * The part of the screen that it covers, up to 1. Without it, the sheet is as
	 * tall as its content, and scrolls it when the screen is too small.
	 */
	coverage?: number;
	children: ReactNode;
};

/**
 * Slides over the screen. Pulling its handle down or pressing around it closes
 * it. Its content keeps its own gestures, which Android would give to the sheet.
 */
export function BottomSheet({
	isOpen,
	onClose,
	askToClose,
	onClosing,
	coverage,
	children,
}: BottomSheetProps) {
	const tallest = useWindowDimensions().height * (coverage ?? MOST) + GRIP;
	/** What it takes to hide it: the most, until it is laid out. */
	const height = useSharedValue(tallest);
	const translateY = useSharedValue(tallest);
	/** Its handle no longer holds it: it would stay up once said to close. */
	const isLeaving = useSharedValue(false);
	const { animationType, skipFade } = useWindowAnimation(isOpen);

	useEffect(() => {
		if (!isOpen) return;
		isLeaving.set(false);
		translateY.set(
			withSequence(
				withTiming(tallest, { duration: 0 }),
				withTiming(0, { duration: 300 })
			)
		);
	}, [isOpen, tallest, translateY, isLeaving]);

	const startToLeave = () => {
		skipFade();
		onClosing?.();
	};

	const slideDown = () => {
		'worklet';
		isLeaving.set(true);
		scheduleOnRN(startToLeave);
		translateY.set(
			withTiming(height.get(), { duration: 200 }, (isFinished) => {
				if (isFinished) scheduleOnRN(onClose);
			})
		);
	};

	const isGuarded = askToClose !== undefined;
	const leave = () => (askToClose ? askToClose(slideDown) : slideDown());

	const pan = Gesture.Pan()
		.onUpdate(({ translationY }) => {
			if (isLeaving.get()) return;
			translateY.set(Math.max(0, translationY));
		})
		.onEnd(({ translationY, velocityY }) => {
			if (isLeaving.get()) return;
			const isPulledDown =
				translationY > height.get() * PULLED_DOWN || velocityY > FLICK;
			if (isPulledDown && !isGuarded) {
				slideDown();
				return;
			}
			translateY.set(withSpring(0, SPRING));
			if (isPulledDown) scheduleOnRN(leave);
		});

	const sheetStyle = useAnimatedStyle(() => ({
		transform: [{ translateY: translateY.get() }],
	}));
	const shadeStyle = useAnimatedStyle(() => ({
		opacity: interpolate(
			translateY.get(),
			[0, height.get()],
			[0.5, 0],
			Extrapolation.CLAMP
		),
	}));

	return (
		<Modal
			animationType={animationType}
			transparent={true}
			visible={isOpen}
			testID="sheet-window"
			onRequestClose={leave}
			statusBarTranslucent={true}
		>
			<GestureHandlerRootView className="flex-1">
				<Animated.View className="flex-1 bg-overlay" style={shadeStyle}>
					<Pressable
						className="flex-1"
						onPress={leave}
						testID="around-sheet"
					/>
				</Animated.View>

				<Animated.View
					className="absolute bottom-0 left-0 right-0"
					style={[
						sheetStyle,
						coverage === undefined
							? { maxHeight: tallest }
							: { height: tallest },
					]}
					onLayout={({ nativeEvent }) =>
						height.set(nativeEvent.layout.height)
					}
					testID="sheet"
				>
					<GestureDetector gesture={pan}>
						<Animated.View
							className="w-full items-center pb-2"
							style={{ paddingTop: GRIP + 10 }}
						>
							<View className="w-24 h-1 bg-fill-strong rounded-full" />
						</Animated.View>
					</GestureDetector>
					{coverage === undefined ? (
						<View className="shrink bg-background rounded-t-3xl px-4 py-3">
							<ScrollView
								alwaysBounceVertical={false}
								testID="sheet-scroll"
							>
								{children}
							</ScrollView>
						</View>
					) : (
						<View className="flex-1 bg-background rounded-t-3xl px-4 py-3">
							{children}
						</View>
					)}
				</Animated.View>

				{/* The one of the app is under the sheet. */}
				{isOpen && <AppToast />}
			</GestureHandlerRootView>
		</Modal>
	);
}

/**
 * The window fades, unless the sheet went down first: the fade would take the
 * presses for half a second more, with nothing left to see. Android keeps it,
 * because it opens another window when the animation changes.
 */
function useWindowAnimation(isOpen: boolean) {
	const [wasOpen, setWasOpen] = useState(isOpen);
	const [isFadeSkipped, setIsFadeSkipped] = useState(false);

	if (isOpen !== wasOpen) {
		setWasOpen(isOpen);
		if (isOpen) setIsFadeSkipped(false);
	}

	return {
		animationType:
			isFadeSkipped && Platform.OS === 'ios'
				? ('none' as const)
				: ('fade' as const),
		skipFade: () => setIsFadeSkipped(true),
	};
}
