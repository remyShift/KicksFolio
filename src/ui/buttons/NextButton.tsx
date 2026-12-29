import { Pressable, Text } from 'react-native';

import { AppText } from '../AppText';

export function NextButton({
	onPress,
	content,
	disabled = false,
	testID,
}: {
	onPress: () => void;
	content: string;
	disabled?: boolean;
	testID?: string;
}) {
	return (
		<Pressable
			className={`${disabled ? 'bg-primary/50' : 'bg-primary'} py-3 px-4 rounded-md flex flex-row items-center justify-between gap-2`}
			onPress={onPress}
			disabled={disabled}
			testID={`${testID}-button`}
		>
			<AppText variant="label" tone="on-primary" className="text-center">
				{content}
			</AppText>
			<Text className="font-bold text-base text-center text-on-primary">{`>>`}</Text>
		</Pressable>
	);
}
