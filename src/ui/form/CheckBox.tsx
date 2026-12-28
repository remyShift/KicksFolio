import { Pressable, Text, View } from 'react-native';

type CheckBoxProps = {
	label: string;
	isChecked: boolean;
	onChange: (isChecked: boolean) => void;
	testID?: string;
};

export function CheckBox({
	label,
	isChecked,
	onChange,
	testID,
}: CheckBoxProps) {
	return (
		<View className="flex-row items-center gap-2">
			<Text className="font-open-sans-semibold text-md text-gray-900">
				{label}
			</Text>
			<Pressable
				onPress={() => onChange(!isChecked)}
				className={`w-8 h-8 border-2 rounded-md items-center justify-center ${
					isChecked
						? 'bg-primary border-primary'
						: 'bg-white border-gray-200'
				}`}
				accessibilityRole="checkbox"
				accessibilityLabel={label}
				accessibilityState={{ checked: isChecked }}
				testID={testID}
			>
				{isChecked && (
					<Text className="text-white text-sm font-bold">✓</Text>
				)}
			</Pressable>
		</View>
	);
}
