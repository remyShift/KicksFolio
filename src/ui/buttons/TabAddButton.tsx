import { Pressable } from 'react-native';
import Animated from 'react-native-reanimated';

import { Icon } from '../Icon';
import { usePressScale } from './use-press-scale';

/** How far it stands above the tab bar, over the end of the screen. */
export const TAB_BUTTON_OVERHANG = 40;

/** In the middle of the tab bar. The tab around it says what it does. */
export function TabAddButton({ onPress }: { onPress: () => void }) {
	const { style, ...pressScale } = usePressScale();

	return (
		<Animated.View
			style={style}
			className="w-16 h-16 mb-12 rounded-full bg-primary"
		>
			<Pressable
				{...pressScale}
				className="flex-1 justify-center items-center"
				onPress={onPress}
				accessible={false}
				focusable={false}
				testID="tab-add-button"
			>
				<Icon name="scan" size={32} tone="on-primary" />
			</Pressable>
		</Animated.View>
	);
}
