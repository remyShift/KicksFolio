import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import MainButton from '@/components/ui/buttons/MainButton';

import { useRefreshMyAccount } from '../../shared/my-account';

/** Shown to someone signed in whose profile was never read on this phone. */
export function UnreachableAccount({ onSignOut }: { onSignOut: () => void }) {
	const { t } = useTranslation();
	const refresh = useRefreshMyAccount();

	return (
		<View className="flex-1 gap-4 bg-background items-center justify-center px-8">
			<Text className="font-open-sans text-gray-500 text-center">
				{t('auth.error.unreachable')}
			</Text>
			<MainButton
				content={t('ui.buttons.retry')}
				backgroundColor="bg-primary"
				onPressAction={() => void refresh()}
			/>
			<MainButton
				content={t('settings.titles.logout')}
				backgroundColor="bg-transparent"
				borderColor="primary"
				textColor="primary"
				onPressAction={onSignOut}
			/>
		</View>
	);
}
