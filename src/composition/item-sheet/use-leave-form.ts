import { useTranslation } from 'react-i18next';
import { Alert } from 'react-native';

import { useSheet } from './sheet';

/** Asks before leaving a form that holds something unsaved. Undefined when nothing would be lost. */
export function useLeaveForm() {
	const { t } = useTranslation();
	const hasUnsavedInput = useSheet((sheet) => sheet.hasUnsavedInput);
	if (!hasUnsavedInput) return undefined;

	return (leave: () => void) =>
		Alert.alert(
			t('alert.titles.leaveForm'),
			t('alert.descriptions.leaveForm'),
			[
				{ text: t('alert.choices.cancel'), style: 'cancel' },
				{
					text: t('alert.choices.leave'),
					style: 'destructive',
					onPress: leave,
				},
			]
		);
}
