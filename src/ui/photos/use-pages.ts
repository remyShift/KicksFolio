import { useState } from 'react';

import { useWindowDimensions } from 'react-native';
import type Animated from 'react-native-reanimated';
import {
	useAnimatedRef,
	useAnimatedScrollHandler,
	useSharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

/** Pages side by side, each as wide as what holds them. */
export function usePages() {
	const window = useWindowDimensions();
	const [width, setWidth] = useState(window.width);
	const [page, setPage] = useState(0);
	const scrollX = useSharedValue(0);
	const scrollRef = useAnimatedRef<Animated.ScrollView>();

	const onScroll = useAnimatedScrollHandler((event) => {
		scrollX.set(event.contentOffset.x);
		scheduleOnRN(setPage, Math.round(event.contentOffset.x / width));
	});

	const goTo = (index: number) => {
		scrollRef.current?.scrollTo({ x: index * width });
		setPage(index);
	};

	return { width, setWidth, page, goTo, scrollX, scrollRef, onScroll };
}
