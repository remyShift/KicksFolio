import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { router } from 'expo-router';

import { BackButton } from '@/ui/buttons/BackButton';
import { PageTitle } from '@/ui/PageTitle';

export default function SettingsHeader() {
	const { t } = useTranslation();

	return (
		<View className="flex-row justify-center h-20 mt-4">
			<PageTitle content={t('settings.titles.settings')} />
			<View className="absolute -top-5 -left-2">
				<BackButton
					onPress={() =>
						router.canGoBack()
							? router.back()
							: router.dismissTo('/(app)/(tabs)/profile')
					}
					hasBorder={false}
				/>
			</View>
		</View>
	);
}
