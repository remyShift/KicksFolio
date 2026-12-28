import { useEffect, useState } from 'react';

import { Pressable, Text, View } from 'react-native';

interface CheckBoxInputProps {
	label?: string;
	checked?: boolean;
	onToggle?: (checked: boolean) => void;
	disabled?: boolean;
	testID?: string;
}

export default function CheckBoxInput({
	label = 'OG Box',
	checked = false,
	onToggle,
	disabled = false,
	testID,
}: CheckBoxInputProps) {
	const [isChecked, setIsChecked] = useState(checked);

	useEffect(() => {
		setIsChecked(checked);
	}, [checked]);

	const handleCheck = () => {
		if (disabled) return;

		const newCheckedState = !isChecked;
		setIsChecked(newCheckedState);

		if (onToggle) {
			onToggle(newCheckedState);
		}
	};

	return (
		<View className="flex-row items-center gap-2">
			<Text className={`font-open-sans-semibold text-md text-gray-900`}>
				{label}
			</Text>

			<Pressable
				onPress={handleCheck}
				disabled={disabled}
				testID={testID}
				className="flex-row items-center gap-3"
			>
				<View
					className={`w-8 h-8 border-2 rounded-md items-center justify-center ${
						isChecked
							? 'bg-primary border-primary'
							: 'bg-white border-gray-200'
					} ${disabled ? 'opacity-50' : ''}`}
				>
					{isChecked && (
						<Text className="text-white text-sm font-bold">✓</Text>
					)}
				</View>
			</Pressable>
		</View>
	);
}
