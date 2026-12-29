import { Pressable } from 'react-native';
import Animated from 'react-native-reanimated';

import { Icon } from '../Icon';
import { usePressScale } from './use-press-scale';

/** In the middle of the tab bar. The tab around it says what it does. */
export function TabAddButton({ onPress }: { onPress: () => void }) {
	const { style, ...pressScale } = usePressScale();

	return (
		<Animated.View
			style={style}
			className="w-16 h-16 mb-12 rounded-full bg-primary justify-center items-center"
		>
			<Pressable {...pressScale} onPress={onPress}>
				<Icon name="scan" size={32} tone="on-primary" />
			</Pressable>
		</Animated.View>
	);
}
