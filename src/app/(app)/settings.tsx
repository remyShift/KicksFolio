import { useTranslation } from 'react-i18next';
import { Alert, ScrollView, Text, View } from 'react-native';

import Constants from 'expo-constants';

import AccountSettings from '@/components/screens/app/settings/accountSettings/AccountSettings';
import { useSignOut } from '@/composition/use-sign-out';
import { useSession } from '@/contexts/authContext';
import { useAuth } from '@/hooks/auth/useAuth';
import useToast from '@/hooks/ui/useToast';
import { NotificationSettings } from '@/modules/notifications';
import { ChangelogMenuItem } from '@/support/changelog/ChangelogMenuItem';
import AppSettings from '@/support/settings/AppSettings';
import SettingsHeader from '@/support/settings/SettingsHeader';
import SettingsMenuItem from '@/ui/settings/SettingsMenuItem';

export default function Settings() {
	const { t } = useTranslation();
	const { user } = useSession();
	const { showSuccessToast, showErrorToast } = useToast();
	const { logout, deleteAccount } = useAuth();
	const signOut = useSignOut();

	const handleDeleteAccount = () => {
		Alert.alert(
			t('alert.titles.deleteAccount'),
			t('alert.descriptions.deleteAccount'),
			[
				{
					text: t('alert.choices.cancel'),
					style: 'cancel',
				},
				{
					text: t('alert.choices.delete'),
					style: 'destructive',
					onPress: () => {
						if (user) {
							deleteAccount(user.id)
								.then(() => {
									logout();
									showSuccessToast(
										t(
											'settings.deleteAccount.accountDeleted'
										),
										t(
											'settings.deleteAccount.accountDeletedDescription'
										)
									);
								})
								.catch((error) => {
									showErrorToast(
										t(
											'settings.deleteAccount.accountDeletionFailed'
										),
										t(
											'settings.deleteAccount.accountDeletionFailedDescription'
										)
									);
								});
						}
					},
				},
			]
		);
	};

	return (
		<View className="flex-1 pt-16 bg-white">
			<ScrollView
				className="flex-1 px-4"
				contentContainerStyle={{ flexGrow: 1, paddingBottom: 32 }}
				showsVerticalScrollIndicator={false}
				testID="settings-container"
			>
				<View className="px-4">
					<SettingsHeader />
				</View>

				<ChangelogMenuItem />

				<View className="gap-4" testID="settings-content">
					<AccountSettings />
					<NotificationSettings />
					<AppSettings username={user?.username} />
				</View>

				<View className="gap-3 mt-6 mb-6">
					<SettingsMenuItem
						icon="log-out-outline"
						label={t('settings.titles.logout')}
						onPress={() => void signOut()}
						color="#6b7280"
						textColor="#374151"
						testID="logout-button"
					/>
					<SettingsMenuItem
						icon="trash-outline"
						label={t('settings.titles.deleteAccount')}
						onPress={handleDeleteAccount}
						color="#dc2626"
						textColor="#dc2626"
						testID="delete-account"
					/>
				</View>

				<View className="items-center py-4 mt-auto">
					<Text className="text-gray-500 text-sm mb-2">
						{t('settings.version', {
							version: Constants.expoConfig?.version,
						})}
					</Text>
					<Text className="text-gray-400 text-xs">
						{t('settings.madeWithLove')}
					</Text>
				</View>
			</ScrollView>
		</View>
	);
}
