import { useEffect, useState } from 'react';

import { AppState } from 'react-native';

import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';

Notifications.setNotificationHandler({
	handleNotification: async () => ({
		shouldPlaySound: true,
		shouldSetBadge: true,
		shouldShowBanner: true,
		shouldShowList: true,
	}),
});

/** Asks for the permission if needed. Null when this phone gets no push. */
export async function askPushToken(): Promise<string | null> {
	if (!Device.isDevice) return null;

	const { status } = await Notifications.requestPermissionsAsync();
	if (status !== 'granted') return null;

	const { data } = await Notifications.getExpoPushTokenAsync({
		projectId: process.env.EXPO_PUBLIC_PROJECT_ID,
	});
	return data;
}

/** Follows the permission, which changes outside of the app. Null until it is known. */
export function useMayPush(): boolean | null {
	const [mayPush, setMayPush] = useState<boolean | null>(null);

	useEffect(() => {
		const read = async () => {
			const { status } = await Notifications.getPermissionsAsync();
			setMayPush(status === 'granted');
		};
		void read();
		const subscription = AppState.addEventListener('change', (state) => {
			if (state === 'active') void read();
		});
		return () => subscription.remove();
	}, []);

	return mayPush;
}

/** The push that was touched last, even when it is the one that started the app. */
export function useTouchedPush(): { data?: unknown } | null {
	const response = Notifications.useLastNotificationResponse();
	return response?.notification.request.content ?? null;
}

/** To call once it is handled, otherwise it comes back at the next mount. */
export const forgetTouchedPush = () =>
	Notifications.clearLastNotificationResponse();

/** A phone may refuse it, which is fine. */
export async function setBadge(count: number) {
	await Notifications.setBadgeCountAsync(count).catch(() => {});
}
