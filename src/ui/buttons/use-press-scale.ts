import { Gesture } from 'react-native-gesture-handler';
import {
	useAnimatedStyle,
	useSharedValue,
	withSpring,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import * as Haptics from 'expo-haptics';

const SPRING = { damping: 10, stiffness: 100 };

const vibrate = () =>
	void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

/** A button that shrinks and vibrates under the finger. */
export function usePressScale(isDisabled = false) {
	const scale = useSharedValue(1);
	const style = useAnimatedStyle(() => ({
		transform: [{ scale: scale.get() }],
	}));

	const gesture = Gesture.Tap()
		.onBegin(() => {
			if (isDisabled) return;
			scale.set(withSpring(0.9, SPRING));
			scheduleOnRN(vibrate);
		})
		.onFinalize(() => {
			scale.set(withSpring(1, SPRING));
		});

	return { style, gesture };
}
