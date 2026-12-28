import { useState } from 'react';

import type { FieldValues } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Text, TextInput, TouchableOpacity, View } from 'react-native';

import Ionicons from '@expo/vector-icons/Ionicons';

import { type TypingProps, useTyping } from './use-typing';

type PasswordFieldProps<Values extends FieldValues> = TypingProps<Values> & {
	label: string;
	description?: string;
};

export function PasswordField<Values extends FieldValues>({
	ref,
	label,
	description,
	placeholder = label,
	...typing
}: PasswordFieldProps<Values>) {
	const { t } = useTranslation();
	const { inputProps, borderColor } = useTyping(typing);
	const [isVisible, setIsVisible] = useState(false);

	return (
		<View className="w-full flex flex-col gap-2">
			<Text className="font-open-sans-bold text-lg text-gray-900">
				{label}
			</Text>
			{description && (
				<Text className="font-open-sans text-sm text-gray-500">
					{description}
				</Text>
			)}
			<View className="relative">
				<TextInput
					ref={ref}
					{...inputProps}
					placeholder={placeholder}
					accessibilityLabel={label}
					secureTextEntry={!isVisible}
					autoCapitalize="none"
					autoComplete="password"
					className={`bg-white border-2 rounded-md p-3 w-full font-open-sans-bold text-gray-900 ${borderColor}`}
				/>
				<TouchableOpacity
					onPress={() => setIsVisible(!isVisible)}
					className="absolute right-4 top-1/2 -translate-y-1/2"
					accessibilityRole="button"
					accessibilityLabel={t(
						`ui.buttons.${isVisible ? 'hidePassword' : 'showPassword'}`
					)}
				>
					<Ionicons
						name={isVisible ? 'eye-off' : 'eye'}
						size={24}
						color="#9CA3AF"
					/>
				</TouchableOpacity>
			</View>
		</View>
	);
}
