import type { ReactNode } from 'react';

import { ActivityIndicator, TouchableOpacity, View } from 'react-native';

import { AppText, type TextTone } from '../AppText';
import { Icon, type IconName } from '../Icon';
import { useColors } from '../theme/use-colors';

interface SettingsMenuItemProps {
	icon: IconName;
	label: string;
	onPress?: () => void;
	/** Of the text and of the icon. The icon is lighter than a text in ink. */
	tone?: TextTone;
	testID?: string;
	isLoading?: boolean;
	rightElement?: ReactNode;
}

export default function SettingsMenuItem({
	icon,
	label,
	onPress,
	tone = 'ink',
	testID,
	isLoading = false,
	rightElement,
}: SettingsMenuItemProps) {
	const colors = useColors();
	const iconTone = tone === 'ink' ? 'ink-muted' : tone;

	// An accessible row would hide the switch inside it from a screen reader. The
	// switch says the same name as the row, so it is the only stop.
	const isNamedByItsRight = rightElement !== undefined;

	const ending = isLoading ? (
		<ActivityIndicator size="small" color={colors[iconTone]} />
	) : (
		<Icon name="open-page" />
	);

	return (
		<TouchableOpacity
			className="w-full p-5 bg-background/100 rounded-xl"
			onPress={onPress}
			testID={`drawer-button-${testID}`}
			disabled={!onPress || isLoading}
			accessible={!isNamedByItsRight}
		>
			<View className="flex-row justify-between items-center">
				<View
					className="flex-row items-center gap-4"
					accessibilityElementsHidden={isNamedByItsRight}
					importantForAccessibility={
						isNamedByItsRight ? 'no-hide-descendants' : 'auto'
					}
				>
					<Icon name={icon} tone={iconTone} />
					<AppText variant="label" tone={tone}>
						{label}
					</AppText>
				</View>

				{rightElement || ending}
			</View>
		</TouchableOpacity>
	);
}
