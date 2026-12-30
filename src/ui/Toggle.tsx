import { Pressable, View } from 'react-native';
import Animated, {
	useAnimatedStyle,
	withSpring,
} from 'react-native-reanimated';

import { AppText } from './AppText';
import { Icon, type IconName } from './Icon';

type Choice = { icon: IconName; name: string };

interface ToggleProps<T extends string> {
	/** What it changes, for a screen reader. */
	label: string;
	leftValue: T;
	rightValue: T;
	currentValue: NoInfer<T>;
	onToggle: (newValue: NoInfer<T>) => void;
	/** An icon shown instead of each value, and the name read for it. */
	choices?: Record<T, Choice>;
	testID?: string;
	px?: number;
}

export default function Toggle<T extends string>({
	label,
	leftValue,
	rightValue,
	currentValue,
	onToggle,
	choices,
	testID,
	px = 4,
}: ToggleProps<T>) {
	const isLeftSelected = currentValue === leftValue;

	const animatedStyle = useAnimatedStyle(() => {
		const targetX = isLeftSelected ? 3 : 46;
		return {
			transform: [
				{
					translateX: withSpring(targetX, {
						damping: 20,
						stiffness: 180,
						mass: 0.5,
					}),
				},
			],
		};
	}, [isLeftSelected]);

	const handlePress = () => {
		const newValue = isLeftSelected ? rightValue : leftValue;
		onToggle(newValue);
	};

	return (
		<View className="flex-row items-center" testID={testID}>
			<Pressable
				className={`w-24 h-8 rounded-full bg-fill relative flex-row items-center justify-between ${choices ? 'px-[3px]' : `px-${px}`}`}
				onPress={handlePress}
				accessibilityRole="button"
				accessibilityLabel={label}
				accessibilityValue={{
					text: choices?.[currentValue].name ?? currentValue,
				}}
			>
				<ToggleSide
					value={leftValue}
					icon={choices?.[leftValue].icon}
					isSelected={isLeftSelected}
				/>
				<ToggleSide
					value={rightValue}
					icon={choices?.[rightValue].icon}
					isSelected={!isLeftSelected}
				/>
				<Animated.View
					className="w-10 h-7 rounded-full bg-primary absolute top-0.5"
					style={animatedStyle}
				/>
			</Pressable>
		</View>
	);
}

type ToggleSideProps = { value: string; icon?: IconName; isSelected: boolean };

function ToggleSide({ value, icon, isSelected }: ToggleSideProps) {
	const tone = isSelected ? 'on-primary' : 'ink-soft';
	if (icon) {
		return (
			<View className="z-10 w-10 items-center">
				<Icon name={icon} size={16} tone={tone} />
			</View>
		);
	}
	return (
		<AppText variant="label-tiny" tone={tone} className="z-10">
			{value.toUpperCase()}
		</AppText>
	);
}
