import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { router } from 'expo-router';

import AppSettings from '@/support/settings/AppSettings';
import SettingsHeader from '@/support/settings/SettingsHeader';
import { AppText } from '@/ui/AppText';
import SettingsMenuItem from '@/ui/settings/SettingsMenuItem';

export default function AnonymousSettings() {
	const { t } = useTranslation();

	const handleLogin = () => {
		router.push('/(auth)/login');
	};

	const handleSignUp = () => {
		router.push('/(auth)/(signup)/sign-up');
	};

	return (
		<View
			className="flex-1 pt-16 bg-surface px-4"
			testID="anonymous-settings-container"
		>
			<SettingsHeader />

			<View className="flex-1 gap-6" testID="anonymous-settings-content">
				<View className="bg-primary/10 p-4 rounded-lg">
					<Text className="font-open-sans-bold text-primary text-center mb-2">
						{t('share.connectToAccess')}
					</Text>
					<AppText tone="primary" className="text-center">
						{t('share.connectToAccessDescription')}
					</AppText>
				</View>

				<AppSettings />

				<SettingsMenuItem
					icon="log-in"
					label={t('auth.buttons.login')}
					onPress={handleLogin}
					tone="primary"
					testID="login-button"
				/>
				<SettingsMenuItem
					icon="log-in"
					label={t('auth.buttons.signUp')}
					onPress={handleSignUp}
					tone="primary"
					testID="login-button"
				/>
			</View>
		</View>
	);
}
