import type { Notifications } from '../domain/notifications';

/** What every adapter does. `create` starts with an account that nobody follows, and `follow` makes someone new follow it. */
export function itBehavesLikeNotifications(
	create: () => Promise<{
		notifications: Notifications;
		accountId: string;
		follow: () => Promise<void>;
	}>
) {
	it('counts what is new, until it is read', async () => {
		const { notifications, accountId, follow } = await create();
		expect(await notifications.unreadCount(accountId)).toBe(0);

		await follow();
		await follow();
		expect(await notifications.unreadCount(accountId)).toBe(2);

		await notifications.markAllRead(accountId);
		expect(await notifications.unreadCount(accountId)).toBe(0);
	});

	it('tells everything by default, then what the settings say', async () => {
		const { notifications, accountId, follow } = await create();
		expect(await notifications.settings(accountId)).toEqual({
			newItems: true,
			newFollowers: true,
		});

		await notifications.changeSettings(accountId, { newFollowers: false });
		await notifications.changeSettings(accountId, { newItems: true });
		await follow();

		expect(await notifications.settings(accountId)).toEqual({
			newItems: true,
			newFollowers: false,
		});
		expect(await notifications.unreadCount(accountId)).toBe(0);
	});

	it('adds and removes a device, even twice', async () => {
		const { notifications, accountId } = await create();
		const token = 'ExponentPushToken[contract]';

		await notifications.addDevice(accountId, token, 'fr');
		await notifications.addDevice(accountId, token, 'en');
		await notifications.removeDevice(accountId, token);
		await expect(
			notifications.removeDevice(accountId, token)
		).resolves.toBeUndefined();
	});
}
