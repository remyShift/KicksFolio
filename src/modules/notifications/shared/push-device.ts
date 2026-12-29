import { useEffect } from 'react';

import { skipToken, useQuery, useQueryClient } from '@tanstack/react-query';

import { askPushToken, useMayPush } from '@/platform/push';

import type { PushLanguage } from '../domain/notifications';
import { useNotificationsDependencies } from './NotificationsProvider';

const deviceKey = (accountId: string | null) => ['push-device', accountId];

/** Adds this phone to the account, again when the language of the push changes. */
export function useAddDevice(language: PushLanguage) {
	const { accountId, notifications } = useNotificationsDependencies();

	const mayPush = useMayPush();
	const { data: added, refetch } = useQuery({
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

	// Refused at first, then allowed in the settings of the phone.
	const isAllowedSince = mayPush === true && added === null;
	useEffect(() => {
		if (isAllowedSince) void refetch();
	}, [isAllowedSince, refetch]);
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
