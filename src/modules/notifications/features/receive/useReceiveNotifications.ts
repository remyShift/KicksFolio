import { useEffect, useEffectEvent } from 'react';

import { AppState } from 'react-native';

import { useMutation } from '@tanstack/react-query';

import { forgetTouchedPush, setBadge, useTouchedPush } from '@/platform/push';

import type { PushData, PushLanguage } from '../../domain/notifications';
import { useNotificationsDependencies } from '../../shared/NotificationsProvider';
import { useAddDevice } from '../../shared/push-device';

/**
 * Makes this phone receive the notifications of the account, and tells which
 * profile the one that was touched is about.
 */
export function useReceiveNotifications({
	language,
	onOpened,
}: {
	language: PushLanguage;
	onOpened: (accountId: string) => void;
}) {
	useAddDevice(language);
	useReadAll();

	useOpenTouched(onOpened);
}

/** Waits for the account: nobody can see a profile before. */
function useOpenTouched(onOpened: (accountId: string) => void) {
	const { accountId: reader } = useNotificationsDependencies();
	const touched = useTouchedPush();

	const open = useEffectEvent((payload: unknown) => {
		const accountId = (payload as Partial<PushData> | null)?.accountId;
		if (accountId) onOpened(accountId);
	});
	useEffect(() => {
		if (!reader || !touched) return;
		forgetTouchedPush();
		open(touched.data);
	}, [reader, touched]);
}

/** Opening the app, or coming back to it, reads everything. */
function useReadAll() {
	const { accountId, notifications } = useNotificationsDependencies();

	const { mutate: readAll } = useMutation({
		mutationFn: async (reader: string) => notifications.markAllRead(reader),
		onSuccess: () => setBadge(0),
	});

	useEffect(() => {
		if (!accountId) return;
		readAll(accountId);
		const subscription = AppState.addEventListener('change', (state) => {
			if (state === 'active') readAll(accountId);
		});
		return () => subscription.remove();
	}, [accountId, readAll]);
}
