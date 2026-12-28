import { GestureDetector } from 'react-native-gesture-handler';
import Animated from 'react-native-reanimated';

import Ionicons from '@expo/vector-icons/Ionicons';

import { usePressScale } from './use-press-scale';

/** In the middle of the tab bar. The tab around it says what it does. */
export function TabAddButton({ onPress }: { onPress: () => void }) {
	const { style, gesture } = usePressScale();

	return (
		<Animated.View
			style={style}
			className="w-16 h-16 mb-12 rounded-full bg-orange-500 justify-center items-center"
		>
			<GestureDetector gesture={gesture}>
				<Animated.View onTouchEnd={onPress}>
					<Ionicons name="barcode-outline" size={32} color="white" />
				</Animated.View>
			</GestureDetector>
		</Animated.View>
	);
}
