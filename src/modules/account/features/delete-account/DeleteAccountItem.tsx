import { useTranslation } from 'react-i18next';
import { Alert } from 'react-native';

import { useMutation } from '@tanstack/react-query';

import useToast from '@/hooks/ui/useToast';
import SettingsMenuItem from '@/ui/settings/SettingsMenuItem';

import { useAccountDependencies } from '../../shared/AccountProvider';

/** Asks first. The end of the session leaves the screens of the account. */
export function DeleteAccountItem() {
	const { t } = useTranslation();
	const { accountId, profiles } = useAccountDependencies();
	const { showSuccessToast, showErrorToast } = useToast();
	const { mutate, isPending } = useMutation({
		mutationFn: async () => {
			if (!accountId) throw new Error('No account to delete');
			await profiles.remove(accountId);
		},
		onSuccess: () =>
			showSuccessToast(
				t('settings.deleteAccount.accountDeleted'),
				t('settings.deleteAccount.accountDeletedDescription')
			),
		onError: () =>
			showErrorToast(
				t('settings.deleteAccount.accountDeletionFailed'),
				t('settings.deleteAccount.accountDeletionFailedDescription')
			),
	});

	const confirm = () =>
		Alert.alert(
			t('alert.titles.deleteAccount'),
			t('alert.descriptions.deleteAccount'),
			[
				{ text: t('alert.choices.cancel'), style: 'cancel' },
				{
					text: t('alert.choices.delete'),
					style: 'destructive',
					onPress: () => mutate(),
				},
			]
		);

	return (
		<SettingsMenuItem
			icon="trash-outline"
			label={t('settings.titles.deleteAccount')}
			onPress={confirm}
			isLoading={isPending}
			color="#dc2626"
			textColor="#dc2626"
			testID="delete-account"
		/>
	);
}
