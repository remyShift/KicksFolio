import { useEffect, useMemo } from 'react';

import { Image, type ImageSourcePropType, View } from 'react-native';
import Animated, {
	cancelAnimation,
	Easing,
	useAnimatedStyle,
	useSharedValue,
	withRepeat,
	withTiming,
} from 'react-native-reanimated';

/** How much wider than high a picture is, in pixels. */
const EXTRA_WIDTH = 50;
/** After each picture, the last one of a set too. */
const GAP = 12;
/** One long move: the picture would jump at the start of each short one. */
const SETS_PER_MOVE = 10_000;

export interface ScrollingImageRowProps {
	images: ImageSourcePropType[];
	direction: 'left' | 'right';
	speed?: number;
	imageSize?: number;
}

export default function ScrollingImageRow({
	images,
	direction,
	speed = 50,
	imageSize = 80,
}: ScrollingImageRowProps) {
	const scrollValue = useSharedValue(0);

	const actualImageWidth = imageSize + EXTRA_WIDTH;
	const singleSetWidth = images.length * (actualImageWidth + GAP);

	const duplicatedImages = useMemo(() => {
		return [...images, ...images];
	}, [images]);

	useEffect(() => {
		const duration = (singleSetWidth / speed) * 1000;

		scrollValue.set(
			withRepeat(
				withTiming(singleSetWidth * SETS_PER_MOVE, {
					duration: duration * SETS_PER_MOVE,
					easing: Easing.linear,
				}),
				-1
			)
		);

		return () => {
			cancelAnimation(scrollValue);
		};
	}, [speed, singleSetWidth, scrollValue]);

	const animatedStyle = useAnimatedStyle(() => {
		'worklet';

		const wrappedValue = scrollValue.get() % singleSetWidth;

		const translateValue =
			direction === 'left'
				? -wrappedValue
				: wrappedValue - singleSetWidth;

		return {
			transform: [{ translateX: translateValue }],
		};
	});

	return (
		<View className="overflow-hidden" style={{ height: imageSize }}>
			<Animated.View
				className="flex-row absolute"
				style={animatedStyle}
				testID="scrolling-strip"
			>
				{duplicatedImages.map((imageSource, index) => (
					<View
						key={`image-${index}`}
						className="rounded-xl overflow-hidden"
						style={{
							width: actualImageWidth,
							height: imageSize,
							marginRight: GAP,
						}}
					>
						<Image
							source={imageSource}
							style={{
								width: actualImageWidth,
								height: imageSize,
							}}
							resizeMode="cover"
						/>
					</View>
				))}
			</Animated.View>
		</View>
	);
}
