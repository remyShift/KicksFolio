import { useTranslation } from 'react-i18next';
import { Alert, Linking } from 'react-native';

import { router } from 'expo-router';

import { useSignOut } from '@/composition/use-sign-out';
import useToast from '@/hooks/ui/useToast';
import SettingsCategory from '@/ui/settings/SettingsCategory';
import SettingsMenuItem from '@/ui/settings/SettingsMenuItem';
import Spacer from '@/ui/settings/Spacer';

export default function AccountSettings() {
	const { t } = useTranslation();
	const { showSuccessToast } = useToast();
	const signOut = useSignOut();

	const handleLogout = () => {
		Alert.alert(t('alert.titles.logout'), t('alert.descriptions.logout'), [
			{
				text: t('alert.choices.cancel'),
				style: 'cancel',
			},
			{
				text: t('alert.choices.logout'),
				style: 'destructive',
				onPress: () => {
					signOut();
					setTimeout(() => {
						showSuccessToast(
							t('alert.titles.loggedOut'),
							t('alert.descriptions.loggedOut')
						);
					}, 200);
				},
			},
		]);
	};

	return (
		<SettingsCategory title={t('settings.titles.account')}>
			<SettingsMenuItem
				icon="person-outline"
				label={t('settings.titles.editProfile')}
				onPress={() => router.push('/edit-profile')}
				testID="edit-profile"
			/>

			<Spacer />

			<SettingsMenuItem
				icon="share-social-outline"
				label={t('settings.titles.socialMedia')}
				onPress={() => router.push('/social-media')}
			/>

			<Spacer />

			<SettingsMenuItem
				icon="exit-outline"
				label={t('settings.titles.logout')}
				onPress={handleLogout}
				testID="logout"
			/>
		</SettingsCategory>
	);
}
