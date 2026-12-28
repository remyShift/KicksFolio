import { Text } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated from 'react-native-reanimated';

import { usePressScale } from './use-press-scale';

type MainButtonProps = {
	content: string;
	onPress: () => void;
	isDisabled?: boolean;
	/** Half of its row otherwise. */
	isWide?: boolean;
	/** For the choice that is not the main one. */
	isOutlined?: boolean;
};

export function MainButton({
	content,
	onPress,
	isDisabled = false,
	isWide = false,
	isOutlined = false,
}: MainButtonProps) {
	const { style, gesture } = usePressScale(isDisabled);

	return (
		<Animated.View
			className={`p-2 rounded-md ${isWide ? 'w-full' : 'w-1/2'} ${
				isOutlined ? 'border border-primary' : 'bg-primary'
			}`}
			style={style}
			testID="main-button"
		>
			<GestureDetector gesture={gesture}>
				<Animated.View
					onTouchEnd={isDisabled ? undefined : onPress}
					accessible
					accessibilityRole="button"
					accessibilityState={{ disabled: isDisabled }}
				>
					<Text
						className={`font-open-sans-bold text-lg text-center ${
							isOutlined ? 'text-primary' : 'text-white'
						}`}
					>
						{content}
					</Text>
				</Animated.View>
			</GestureDetector>
		</Animated.View>
	);
}
