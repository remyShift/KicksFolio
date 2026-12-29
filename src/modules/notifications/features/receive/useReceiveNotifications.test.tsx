import { AppState } from 'react-native';

import * as ExpoNotifications from 'expo-notifications';

import { act, renderHook, waitFor } from '@testing-library/react-native';
import { create } from 'zustand';

import type { PushLanguage } from '../../domain/notifications';
import { createMemoryNotifications } from '../../infra/memory-notifications';
import {
	ACCOUNT_ID,
	notificationsWrapper,
} from '../../shared/notifications-wrapper';
import { useRemoveDevice } from '../../shared/push-device';
import { useReceiveNotifications } from './useReceiveNotifications';

const TOKEN = 'ExponentPushToken[phone]';

const usePhone = create(() => ({
	accountId: ACCOUNT_ID as string | null,
	touched: null as ExpoNotifications.NotificationResponse | null,
}));

jest.mock('expo-device', () => ({ isDevice: true }));

async function setup({ isAllowed = true } = {}) {
	// Expo keeps the last one, from before the app started too.
	jest.mocked(
		ExpoNotifications.useLastNotificationResponse
	).mockImplementation(() => usePhone(({ touched }) => touched));
	jest.mocked(
		ExpoNotifications.clearLastNotificationResponse
	).mockImplementation(() => usePhone.setState({ touched: null }));
	(ExpoNotifications.requestPermissionsAsync as jest.Mock).mockResolvedValue({
		status: isAllowed ? 'granted' : 'denied',
	});
	(ExpoNotifications.getPermissionsAsync as jest.Mock).mockResolvedValue({
		status: isAllowed ? 'granted' : 'denied',
	});
	(ExpoNotifications.getExpoPushTokenAsync as jest.Mock).mockResolvedValue({
		data: TOKEN,
	});
	const notifications = createMemoryNotifications();
	const addDevice = jest.spyOn(notifications, 'addDevice');
	const removeDevice = jest.spyOn(notifications, 'removeDevice');
	const onOpened = jest.fn();
	const { rerender, result } = await renderHook(
		({ language }: { language: PushLanguage }) => {
			useReceiveNotifications({ language, onOpened });
			return useRemoveDevice();
		},
		{
			wrapper: notificationsWrapper(notifications, () =>
				usePhone(({ accountId }) => accountId)
			),
			initialProps: { language: 'fr' },
		}
	);
	return {
		notifications,
		addDevice,
		removeDevice,
		onOpened,
		rerender,
		leave: () => result.current(),
	};
}

const touch = (payload: unknown) =>
	act(async () =>
		usePhone.setState({
			touched: {
				notification: { request: { content: { data: payload } } },
			} as ExpoNotifications.NotificationResponse,
		})
	);

describe('useReceiveNotifications', () => {
	beforeEach(() =>
		usePhone.setState({ accountId: ACCOUNT_ID, touched: null })
	);

	it('adds this phone, again when the language changes', async () => {
		const { addDevice, rerender } = await setup();
		await waitFor(() =>
			expect(addDevice).toHaveBeenLastCalledWith(ACCOUNT_ID, TOKEN, 'fr')
		);

		await rerender({ language: 'en' });

		await waitFor(() =>
			expect(addDevice).toHaveBeenLastCalledWith(ACCOUNT_ID, TOKEN, 'en')
		);
	});

	it('removes this phone when the account leaves it', async () => {
		const { addDevice, removeDevice, leave } = await setup();
		await waitFor(() => expect(addDevice).toHaveBeenCalled());

		await act(leave);

		expect(removeDevice).toHaveBeenCalledWith(ACCOUNT_ID, TOKEN);
	});

	it('adds this phone once it allows what it refused', async () => {
		const listen = jest.spyOn(AppState, 'addEventListener');
		const { addDevice } = await setup({ isAllowed: false });
		expect(addDevice).not.toHaveBeenCalled();
		const allowed = { status: 'granted' };
		(
			ExpoNotifications.requestPermissionsAsync as jest.Mock
		).mockResolvedValue(allowed);
		(ExpoNotifications.getPermissionsAsync as jest.Mock).mockResolvedValue(
			allowed
		);

		await act(async () => {
			for (const [, onChange] of listen.mock.calls) onChange('active');
		});

		await waitFor(() =>
			expect(addDevice).toHaveBeenCalledWith(ACCOUNT_ID, TOKEN, 'fr')
		);
		expect(addDevice).toHaveBeenCalledTimes(1);
	});

	it('adds nothing when the notifications are refused', async () => {
		const { addDevice, removeDevice, leave } = await setup({
			isAllowed: false,
		});

		await act(leave);

		expect(addDevice).not.toHaveBeenCalled();
		expect(removeDevice).not.toHaveBeenCalled();
	});

	it('reads everything when the app opens, and when it comes back', async () => {
		const listen = jest.spyOn(AppState, 'addEventListener');
		const { notifications } = await setup();
		await waitFor(() =>
			expect(ExpoNotifications.setBadgeCountAsync).toHaveBeenCalledWith(0)
		);

		notifications.follow(ACCOUNT_ID);
		expect(await notifications.unreadCount(ACCOUNT_ID)).toBe(1);
		await act(async () => {
			for (const [, listener] of listen.mock.calls) listener('active');
		});

		expect(await notifications.unreadCount(ACCOUNT_ID)).toBe(0);
	});

	it('tells which profile the touched one is about', async () => {
		const { onOpened } = await setup();

		await touch({ type: 'user_followed', accountId: 'alice' });
		expect(onOpened).toHaveBeenLastCalledWith('alice');

		await touch(null);
		expect(onOpened).toHaveBeenCalledTimes(1);
	});

	it('opens the one that started the app, once', async () => {
		await touch({ type: 'user_followed', accountId: 'alice' });

		const { onOpened } = await setup();
		expect(onOpened).toHaveBeenCalledWith('alice');

		const next = await setup();
		expect(next.onOpened).not.toHaveBeenCalled();
	});

	it('waits for the account to open it', async () => {
		usePhone.setState({ accountId: null });
		await touch({ type: 'user_followed', accountId: 'alice' });
		const { onOpened } = await setup();
		expect(onOpened).not.toHaveBeenCalled();

		await act(async () => usePhone.setState({ accountId: ACCOUNT_ID }));

		expect(onOpened).toHaveBeenCalledWith('alice');
	});
});
