import { Linking } from 'react-native';
import Toast from 'react-native-toast-message';

import * as ExpoNotifications from 'expo-notifications';

import {
	fireEvent,
	render,
	screen,
	waitFor,
	within,
} from '@testing-library/react-native';

import { UnreachableError } from '@/platform/unreachable';

import { createMemoryNotifications } from '../../infra/memory-notifications';
import {
	ACCOUNT_ID,
	notificationsWrapper,
} from '../../shared/notifications-wrapper';
import { NotificationSettings } from './NotificationSettings';

async function setup({
	mayPush = true,
	notifications = createMemoryNotifications(),
} = {}) {
	(ExpoNotifications.getPermissionsAsync as jest.Mock).mockResolvedValue({
		status: mayPush ? 'granted' : 'denied',
	});
	await render(<NotificationSettings />, {
		wrapper: notificationsWrapper(notifications),
	});
	await screen.findByText(
		`Push Notifications (${mayPush ? 'Enabled' : 'Disabled'})`
	);
	return notifications;
}

const press = (name: string) =>
	fireEvent.press(within(screen.getByTestId(name)).getByText('ON'));

describe('NotificationSettings', () => {
	let showToast: jest.SpyInstance;

	beforeEach(() => {
		showToast = jest.spyOn(Toast, 'show').mockImplementation(() => {});
	});

	it('stops one kind of notification, and keeps the other', async () => {
		const notifications = await setup();

		await press('new-followers');

		await waitFor(async () =>
			expect(await notifications.settings(ACCOUNT_ID)).toEqual({
				newItems: true,
				newFollowers: false,
			})
		);
		expect(showToast).toHaveBeenLastCalledWith(
			expect.objectContaining({
				text2: 'New followers notifications disabled.',
			})
		);
	});

	it('turns it on again', async () => {
		const notifications = createMemoryNotifications();
		await notifications.changeSettings(ACCOUNT_ID, { newItems: false });
		await setup({ notifications });

		await press('following-additions');

		await waitFor(async () =>
			expect(await notifications.settings(ACCOUNT_ID)).toMatchObject({
				newItems: true,
			})
		);
	});

	it('says so when the change is refused', async () => {
		await setup({
			notifications: {
				...createMemoryNotifications(),
				changeSettings: () => Promise.reject(new UnreachableError()),
			},
		});

		await press('new-followers');

		await waitFor(() =>
			expect(showToast).toHaveBeenLastCalledWith(
				expect.objectContaining({
					type: 'error',
					text1: 'Settings Error',
					text2: 'The server does not answer. Check your connection, then try again.',
				})
			)
		);
	});

	it('changes nothing while the phone refuses notifications', async () => {
		const notifications = await setup({ mayPush: false });

		await press('new-followers');

		expect(showToast).toHaveBeenLastCalledWith(
			expect.objectContaining({ text1: 'Permission Required' })
		);
		expect(await notifications.settings(ACCOUNT_ID)).toEqual({
			newItems: true,
			newFollowers: true,
		});
	});

	it.each([
		['off while the phone refuses them', false, 'OFF'],
		['on once the phone allows them', true, 'ON'],
	])('shows the notifications %s', async (_, mayPush, shown) => {
		await setup({ mayPush });

		for (const name of ['following-additions', 'new-followers']) {
			expect(
				within(screen.getByTestId(name)).getByRole('button')
			).toHaveAccessibilityValue({ text: shown });
		}
	});

	it('shows my choices until the phone tells if it allows them', async () => {
		(ExpoNotifications.getPermissionsAsync as jest.Mock).mockReturnValue(
			new Promise(() => {})
		);
		await render(<NotificationSettings />, {
			wrapper: notificationsWrapper(createMemoryNotifications()),
		});

		expect(
			within(screen.getByTestId('new-followers')).getByRole('button')
		).toHaveAccessibilityValue({ text: 'ON' });
	});

	it('opens the settings of the phone', async () => {
		const openSettings = jest
			.spyOn(Linking, 'openSettings')
			.mockResolvedValue();
		await setup();

		await fireEvent.press(screen.getByTestId(/push-notifications/));

		expect(openSettings).toHaveBeenCalled();
	});
});
