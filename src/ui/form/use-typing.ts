import { type Ref, type RefObject, useState } from 'react';

import {
	type Control,
	type FieldPath,
	type FieldValues,
	useController,
} from 'react-hook-form';
import { Keyboard, type TextInputInstance } from 'react-native';

import { useColors } from '../theme/use-colors';

/** What every field to type in needs. `useTextForm` gives most of it. */
export type TypingProps<Values extends FieldValues> = {
	ref?: Ref<TextInputInstance>;
	name: FieldPath<Values>;
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	control: Control<Values, any, any>;
	placeholder?: string;
	error?: string;
	/** Read once the field is checked, when `error` is still the old one. */
	getFieldError?: () => string | undefined;
	onFocus?: () => void;
	/** Not called for an empty field. */
	onBlur?: () => Promise<void>;
	nextInputRef?: RefObject<TextInputInstance | null>;
	/** For the last field, instead of going to the next one. */
	onSubmitEditing?: () => void;
};

export function useTyping<Values extends FieldValues>({
	name,
	control,
	error,
	getFieldError,
	onFocus,
	onBlur,
	nextInputRef,
	onSubmitEditing,
}: TypingProps<Values>) {
	const { field } = useController({ name, control });
	const colors = useColors();
	const [isFocused, setIsFocused] = useState(false);
	const value: string = field.value ?? '';

	const check = async () => {
		if (value.trim() !== '') await onBlur?.();
	};
	const submit = async () => {
		await check();
		if (getFieldError?.()) Keyboard.dismiss();
		else if (onSubmitEditing) onSubmitEditing();
		else nextInputRef?.current?.focus();
	};

	return {
		inputProps: {
			value,
			onChangeText: field.onChange,
			onFocus: () => {
				setIsFocused(true);
				onFocus?.();
			},
			onBlur: () => {
				setIsFocused(false);
				void check();
			},
			onSubmitEditing: submit,
			// Otherwise the keyboard starts to close before the next field takes
			// it, and the form scrolls back.
			submitBehavior: nextInputRef ? ('submit' as const) : undefined,
			returnKeyType: onSubmitEditing
				? ('done' as const)
				: ('next' as const),
			placeholderTextColor: colors['ink-faint'],
		},
		borderColor: error
			? 'border-danger'
			: isFocused
				? 'border-primary'
				: 'border-line',
	};
}
