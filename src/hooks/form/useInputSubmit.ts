import { ForwardedRef, RefObject } from 'react';

import { Keyboard, TextInputInstance } from 'react-native';

interface UseInputSubmitProps {
	ref: ForwardedRef<TextInputInstance>;
	fieldName: string;
	getFieldError: (fieldName: string) => string | undefined;
	nextInputRef?: RefObject<TextInputInstance | null>;
	onSubmitEditing?: () => void;
	setIsFocused: (value: boolean) => void;
	onBlur?: (value: string) => Promise<void>;
	value?: string;
}

export const useInputSubmit = ({
	ref,
	fieldName,
	getFieldError,
	nextInputRef,
	onSubmitEditing,
	setIsFocused,
	onBlur,
	value,
}: UseInputSubmitProps) => {
	const handleSubmitEditing = async () => {
		if (onBlur && value) {
			await onBlur(value);
		}

		const currentError = getFieldError(fieldName);

		if (currentError) {
			setIsFocused(false);
			Keyboard.dismiss();
			(ref as React.RefObject<TextInputInstance>)?.current?.blur();
			return;
		}

		if (onSubmitEditing) {
			onSubmitEditing();
		} else if (nextInputRef && nextInputRef.current && !currentError) {
			nextInputRef.current.focus();
		}
	};

	return { handleSubmitEditing };
};
