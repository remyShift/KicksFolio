import { useState } from 'react';

import {
	type Control,
	type FieldPath,
	type FieldValues,
	useController,
} from 'react-hook-form';
import { Pressable, ScrollView, Text, View } from 'react-native';

import MaterialIcons from '@expo/vector-icons/MaterialIcons';

type SelectFieldProps<Values extends FieldValues> = {
	name: FieldPath<Values>;
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	control: Control<Values, any, any>;
	placeholder: string;
	options: { label: string; value: string }[];
	error?: string;
	onFocus?: () => void;
	testID: string;
};

export function SelectField<Values extends FieldValues>({
	name,
	control,
	placeholder,
	options,
	error,
	onFocus,
	testID,
}: SelectFieldProps<Values>) {
	const { field } = useController({ name, control });
	const [isOpen, setIsOpen] = useState(false);
	const chosen = options.find(({ value }) => value === field.value);

	const toggle = () => {
		if (!isOpen) onFocus?.();
		setIsOpen(!isOpen);
	};
	const choose = (value: string) => {
		field.onChange(value);
		setIsOpen(false);
	};

	const border = error
		? 'rounded-md border-red-500'
		: isOpen
			? 'rounded-t-md border-primary'
			: 'rounded-md border-gray-200';

	return (
		<View className="w-[49.5%]">
			<Pressable
				onPress={toggle}
				className={`bg-white p-2 border-2 flex-row justify-between items-center ${border}`}
				accessibilityRole="button"
				accessibilityState={{ expanded: isOpen }}
				testID={`${testID}-input`}
			>
				<Text
					className={`font-open-sans-bold-italic text-base ${chosen ? 'text-gray-900' : 'text-gray-400'}`}
					testID={`${testID}-input-value`}
				>
					{chosen ? chosen.label.toUpperCase() : placeholder}
				</Text>
				<MaterialIcons
					name={isOpen ? 'keyboard-arrow-up' : 'keyboard-arrow-down'}
					size={24}
					color="black"
				/>
			</Pressable>

			{/* Pushes what follows: Android would give the touches of a list
			    laid over the fields to them. */}
			{isOpen && (
				<ScrollView
					nestedScrollEnabled
					keyboardShouldPersistTaps="handled"
					className="max-h-48 bg-white rounded-b-md border-x-2 border-b-2 border-primary"
				>
					{options.map(({ label, value }) => (
						<Pressable
							key={value}
							className="p-3 border-b border-gray-200"
							onPress={() => choose(value)}
						>
							<Text className="font-open-sans-bold-italic text-gray-900">
								{label.toUpperCase()}
							</Text>
						</Pressable>
					))}
				</ScrollView>
			)}
		</View>
	);
}
