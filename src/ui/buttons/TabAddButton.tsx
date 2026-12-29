import { GestureDetector } from 'react-native-gesture-handler';
import Animated from 'react-native-reanimated';

import { Icon } from '../Icon';
import { usePressScale } from './use-press-scale';

/** How far it stands above the tab bar, over the end of the screen. */
export const TAB_BUTTON_OVERHANG = 40;

/** In the middle of the tab bar. The tab around it says what it does. */
export function TabAddButton({ onPress }: { onPress: () => void }) {
	const { style, gesture } = usePressScale();

	return (
		<Animated.View
			style={style}
			className="w-16 h-16 mb-12 rounded-full bg-primary justify-center items-center"
		>
			<GestureDetector gesture={gesture}>
				<Animated.View onTouchEnd={onPress}>
					<Icon name="scan" size={32} tone="on-primary" />
				</Animated.View>
			</GestureDetector>
		</Animated.View>
	);
}
