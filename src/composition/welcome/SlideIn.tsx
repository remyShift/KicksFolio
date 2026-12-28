import type { ReactNode } from 'react';

import Animated, { FadeInUp } from 'react-native-reanimated';

type SlideInProps = { delay?: number; children: ReactNode };

export function SlideIn({ delay = 0, children }: SlideInProps) {
	return (
		<Animated.View
			entering={FadeInUp.duration(800).delay(delay)}
			style={{ width: '100%' }}
		>
			{children}
		</Animated.View>
	);
}
