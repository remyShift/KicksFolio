import { Keyboard, Pressable } from 'react-native';
import Animated from 'react-native-reanimated';

import { AppText } from '../AppText';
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
	const { style, ...pressScale } = usePressScale();

	return (
		<Animated.View
			className={`rounded-md ${isWide ? 'w-full' : 'w-1/2'} ${
				isOutlined ? 'border border-primary' : 'bg-primary'
			}`}
			style={style}
			testID="main-button"
		>
			<Pressable
				{...pressScale}
				className="p-2"
				onPress={() => {
					// A form answers above its fields, out of sight while one is typed in.
					Keyboard.dismiss();
					onPress();
				}}
				disabled={isDisabled}
				accessibilityRole="button"
			>
				<AppText
					variant="title"
					tone={isOutlined ? 'primary' : 'on-primary'}
					className={`text-center ${isDisabled ? 'opacity-50' : ''}`}
				>
					{content}
				</AppText>
			</Pressable>
		</Animated.View>
	);
}
