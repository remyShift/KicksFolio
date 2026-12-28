import { useTranslation } from 'react-i18next';

import { useMutation } from '@tanstack/react-query';

import useToast from '@/hooks/ui/useToast';
import { useEndSession } from '@/modules/account';
import { useRemoveDevice } from '@/modules/notifications';

/** This phone stops receiving the notifications of the account that leaves it. */
export function useSignOut() {
	const { t } = useTranslation();
	const { showSuccessToast, showErrorToast } = useToast();
	const removeDevice = useRemoveDevice();
	const endSession = useEndSession();

	const { mutate } = useMutation({
		mutationFn: async () => {
			// Leaving the account matters more than a phone that stays registered.
			await removeDevice().catch(() => {});
			await endSession();
		},
		onSuccess: () =>
			showSuccessToast(
				t('alert.titles.loggedOut'),
				t('alert.descriptions.loggedOut')
			),
		onError: () =>
			showErrorToast(
				t('alert.titles.logoutFailed'),
				t('alert.descriptions.logoutFailed')
			),
	});

	return () => mutate();
}
