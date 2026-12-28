import Animated, {
	Extrapolation,
	interpolate,
	interpolateColor,
	type SharedValue,
	useAnimatedStyle,
} from 'react-native-reanimated';

type PageDotProps = {
	index: number;
	scrollX: SharedValue<number>;
	pageWidth: number;
};

/** Grows as its page comes in. */
export function PageDot({ index, scrollX, pageWidth }: PageDotProps) {
	const style = useAnimatedStyle(() => {
		const around = [index - 1, index, index + 1].map(
			(page) => page * pageWidth
		);
		const x = scrollX.get();
		return {
			width: interpolate(x, around, [8, 40, 8], Extrapolation.CLAMP),
			opacity: interpolate(x, around, [0.8, 1, 0.8], Extrapolation.CLAMP),
			backgroundColor: interpolateColor(x, around, [
				'#FF6B3580',
				'#FF6B35',
				'#FF6B3580',
			]),
		};
	});

	return <Animated.View style={[{ height: 8, borderRadius: 4 }, style]} />;
}
