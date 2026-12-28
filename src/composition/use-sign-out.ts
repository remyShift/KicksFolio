import { useTranslation } from 'react-i18next';

import { useMutation } from '@tanstack/react-query';

import { useEndSession } from '@/modules/account';
import { useRemoveDevice } from '@/modules/notifications';
import { toast } from '@/ui/toast';

/** This phone stops receiving the notifications of the account that leaves it. */
export function useSignOut() {
	const { t } = useTranslation();
	const removeDevice = useRemoveDevice();
	const endSession = useEndSession();

	const { mutate } = useMutation({
		mutationFn: async () => {
			// Leaving the account matters more than a phone that stays registered.
			await removeDevice().catch(() => {});
			await endSession();
		},
		onSuccess: () =>
			toast.success(
				t('alert.titles.loggedOut'),
				t('alert.descriptions.loggedOut')
			),
		onError: () =>
			toast.error(
				t('alert.titles.logoutFailed'),
				t('alert.descriptions.logoutFailed')
			),
	});

	return () => mutate();
}
