import {
	useAnimatedStyle,
	useSharedValue,
	withSpring,
} from 'react-native-reanimated';

import * as Haptics from 'expo-haptics';

const SPRING = { damping: 10, stiffness: 100 };

const vibrate = () =>
	void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

/** For a `Pressable` that shrinks and vibrates under the finger. */
export function usePressScale() {
	const scale = useSharedValue(1);
	const style = useAnimatedStyle(() => ({
		transform: [{ scale: scale.get() }],
	}));

	return {
		style,
		onPressIn: () => {
			scale.set(withSpring(0.9, SPRING));
			vibrate();
		},
		onPressOut: () => scale.set(withSpring(1, SPRING)),
	};
}
