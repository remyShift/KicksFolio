import { useEffect } from 'react';

import Animated, {
	Easing,
	useAnimatedStyle,
	useSharedValue,
	withRepeat,
	withTiming,
} from 'react-native-reanimated';

import { Icon } from '@/ui/Icon';

export function SpinningShoe() {
	const angle = useSharedValue(0);

	useEffect(() => {
		angle.set(
			withRepeat(
				withTiming(360, { duration: 2000, easing: Easing.linear }),
				-1
			)
		);
	}, [angle]);

	const style = useAnimatedStyle(() => ({
		transform: [{ rotate: `${angle.get()}deg` }, { scaleX: -1 }],
	}));

	return (
		<Animated.View style={style}>
			<Icon name="sneaker" size={50} tone="on-primary" />
		</Animated.View>
	);
}
