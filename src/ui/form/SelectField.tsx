import { useState } from 'react';

import {
	type Control,
	type FieldPath,
	type FieldValues,
	useController,
} from 'react-hook-form';
import { Pressable, ScrollView, Text, View } from 'react-native';
import Animated, {
	useAnimatedStyle,
	withTiming,
} from 'react-native-reanimated';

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

	const listStyle = useAnimatedStyle(() => ({
		opacity: withTiming(isOpen ? 1 : 0),
		transform: [{ translateY: withTiming(isOpen ? 0 : -20) }],
	}));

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
		<View
			className="w-[49.5%] relative"
			style={{ zIndex: isOpen ? 99999 : 1 }}
		>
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

			<Animated.View
				className="absolute top-full left-0 right-0 bg-white rounded-b-md border-x-2 border-b-2 border-primary shadow-2xl"
				style={[
					listStyle,
					{ maxHeight: 200, zIndex: 99999, elevation: 20 },
				]}
				pointerEvents={isOpen ? 'auto' : 'none'}
			>
				<ScrollView nestedScrollEnabled className="max-h-48">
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
			</Animated.View>
		</View>
	);
}
