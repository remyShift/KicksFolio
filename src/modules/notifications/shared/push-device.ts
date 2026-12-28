import { skipToken, useQuery, useQueryClient } from '@tanstack/react-query';

import { askPushToken } from '@/platform/push';

import type { PushLanguage } from '../domain/notifications';
import { useNotificationsDependencies } from './NotificationsProvider';

const deviceKey = (accountId: string | null) => ['push-device', accountId];

/** Adds this phone to the account, again when the language of the push changes. */
export function useAddDevice(language: PushLanguage) {
	const { accountId, notifications } = useNotificationsDependencies();

	useQuery({
		queryKey: [...deviceKey(accountId), language],
		queryFn: accountId
			? async () => {
					const token = await askPushToken();
					if (token) {
						await notifications.addDevice(
							accountId,
							token,
							language
						);
					}
					return token;
				}
			: skipToken,
		staleTime: Infinity,
		// Added again each time the app starts.
		gcTime: 0,
	});
}

/** To call before signing out: this phone stops receiving for the account. */
export function useRemoveDevice() {
	const { accountId, notifications } = useNotificationsDependencies();
	const queryClient = useQueryClient();

	return async () => {
		const [, token] =
			queryClient
				.getQueriesData<string | null>({
					queryKey: deviceKey(accountId),
				})
				.find(([, added]) => added) ?? [];
		if (accountId && token) {
			await notifications.removeDevice(accountId, token);
		}
	};
}
