import { useState } from 'react';

import type { FieldValues } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { TextInput, TouchableOpacity, View } from 'react-native';

import { AppText } from '../AppText';
import { Icon } from '../Icon';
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
			<AppText variant="title">{label}</AppText>
			{description && <AppText tone="ink-muted">{description}</AppText>}
			<View className="relative">
				<TextInput
					ref={ref}
					{...inputProps}
					placeholder={placeholder}
					accessibilityLabel={label}
					secureTextEntry={!isVisible}
					autoCapitalize="none"
					autoComplete="password"
					className={`bg-surface border-2 rounded-md p-3 w-full font-open-sans-bold text-ink ${borderColor}`}
				/>
				<TouchableOpacity
					onPress={() => setIsVisible(!isVisible)}
					className="absolute right-4 top-1/2 -translate-y-1/2"
					accessibilityRole="button"
					accessibilityLabel={t(
						`ui.buttons.${isVisible ? 'hidePassword' : 'showPassword'}`
					)}
				>
					<Icon name={isVisible ? 'hide' : 'show'} tone="ink-faint" />
				</TouchableOpacity>
			</View>
		</View>
	);
}
