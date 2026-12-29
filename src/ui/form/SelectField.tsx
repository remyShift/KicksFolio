import { useState } from 'react';

import {
	type Control,
	type FieldPath,
	type FieldValues,
	useController,
} from 'react-hook-form';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { AppText } from '../AppText';
import { Icon } from '../Icon';

type SelectFieldProps<Values extends FieldValues> = {
	name: FieldPath<Values>;
	// biome-ignore lint/suspicious/noExplicitAny: a field works in any form, whatever its context and its output.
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

	return (
		<View className="w-[49.5%]">
			<Pressable
				onPress={toggle}
				className={`bg-surface p-2 border-2 flex-row justify-between items-center ${borderOf({ error, isOpen })}`}
				accessibilityRole="button"
				accessibilityState={{ expanded: isOpen }}
				testID={`${testID}-input`}
			>
				<AppText
					variant="choice"
					tone={chosen ? 'ink' : 'ink-faint'}
					testID={`${testID}-input-value`}
				>
					{chosen ? chosen.label.toUpperCase() : placeholder}
				</AppText>
				<Icon name={isOpen ? 'collapse' : 'expand'} />
			</Pressable>

			{/* Pushes what follows: Android would give the touches of a list
			    laid over the fields to them. */}
			{isOpen && (
				<ScrollView
					nestedScrollEnabled
					keyboardShouldPersistTaps="handled"
					className="max-h-48 bg-surface rounded-b-md border-x-2 border-b-2 border-primary"
				>
					{options.map(({ label, value }) => (
						<Pressable
							key={value}
							className="p-3 border-b border-line"
							onPress={() => choose(value)}
						>
							<Text className="font-open-sans-bold-italic text-ink">
								{label.toUpperCase()}
							</Text>
						</Pressable>
					))}
				</ScrollView>
			)}
		</View>
	);
}

function borderOf({ error, isOpen }: { error?: string; isOpen: boolean }) {
	if (error) return 'rounded-md border-danger';
	return isOpen ? 'rounded-t-md border-primary' : 'rounded-md border-line';
}
