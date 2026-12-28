import type { FieldValues } from 'react-hook-form';
import { Text, TextInput, type TextInputProps, View } from 'react-native';

import { FIELD_HEIGHT, TEXT_AREA_HEIGHT } from './field-margin';
import { type TypingProps, useTyping } from './use-typing';

type TextFieldProps<Values extends FieldValues> = TypingProps<Values> &
	Pick<
		TextInputProps,
		| 'accessibilityLabel'
		| 'autoCapitalize'
		| 'autoComplete'
		| 'autoCorrect'
		| 'editable'
		| 'keyboardType'
		| 'maxLength'
		| 'multiline'
		| 'numberOfLines'
		| 'scrollEnabled'
		| 'textAlignVertical'
	> & { label?: string; testID?: string };

export function TextField<Values extends FieldValues>({
	ref,
	label,
	placeholder = label,
	accessibilityLabel = label,
	autoCapitalize = 'none',
	autoComplete = 'off',
	// Only what is not an address nor a name.
	autoCorrect = autoComplete === 'off',
	editable = true,
	multiline = false,
	scrollEnabled = false,
	textAlignVertical = multiline ? 'top' : 'center',
	keyboardType,
	maxLength,
	numberOfLines,
	testID,
	...typing
}: TextFieldProps<Values>) {
	const { inputProps, borderColor } = useTyping(typing);

	return (
		<View className="flex flex-col gap-2 w-full">
			{label && (
				<Text className="font-open-sans-bold text-lg text-gray-900">
					{label}
				</Text>
			)}
			<TextInput
				ref={ref}
				{...inputProps}
				clearButtonMode="while-editing"
				placeholder={placeholder}
				accessibilityLabel={accessibilityLabel}
				autoCapitalize={autoCapitalize}
				autoComplete={autoComplete}
				autoCorrect={autoCorrect}
				editable={editable}
				keyboardType={keyboardType}
				maxLength={maxLength}
				multiline={multiline}
				numberOfLines={numberOfLines}
				scrollEnabled={scrollEnabled}
				textAlignVertical={textAlignVertical}
				style={{ height: multiline ? TEXT_AREA_HEIGHT : FIELD_HEIGHT }}
				className={`rounded-md p-2 border-2 w-full font-open-sans-semibold ${
					editable
						? `bg-white text-gray-900 ${borderColor}`
						: 'bg-gray-100 text-gray-500 border-gray-200'
				}`}
				testID={testID && `${testID}-input`}
			/>
		</View>
	);
}
