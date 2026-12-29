import { useTranslation } from 'react-i18next';
import { Alert } from 'react-native';

import { useMutation } from '@tanstack/react-query';

import { failureMessage } from '@/platform/unreachable';
import SettingsMenuItem from '@/ui/settings/SettingsMenuItem';
import { toast } from '@/ui/toast';

import { useAccountDependencies } from '../../shared/AccountProvider';

/** Asks first. The end of the session leaves the screens of the account. */
export function DeleteAccountItem() {
	const { t } = useTranslation();
	const { accountId, profiles } = useAccountDependencies();
	const { mutate, isPending } = useMutation({
		mutationFn: async () => {
			if (!accountId) throw new Error('No account to delete');
			await profiles.remove(accountId);
		},
		onSuccess: () =>
			toast.success(
				t('settings.deleteAccount.accountDeleted'),
				t('settings.deleteAccount.accountDeletedDescription')
			),
		onError: (error) =>
			toast.error(
				t('settings.deleteAccount.accountDeletionFailed'),
				t(
					failureMessage(
						error,
						'settings.deleteAccount.accountDeletionFailedDescription'
					)
				)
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
			icon="delete-account"
			label={t('settings.titles.deleteAccount')}
			onPress={confirm}
			isLoading={isPending}
			tone="danger-ink"
			testID="delete-account"
		/>
	);
}
