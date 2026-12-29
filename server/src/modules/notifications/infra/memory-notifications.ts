import type { NotificationSettings } from '@/modules/notifications/domain/notifications';

import type { Device, Devices } from '../domain/devices';
import type { Inbox, Notices } from '../domain/inbox';
import { DEFAULT_SETTINGS, type Notice } from '../domain/notice';

type Told = Notice & {
	recipientId: string;
	minutesAgo: number;
	isRead: boolean;
};

/** For tests. The phones show how many notifications are unread, so both are together. */
export function createMemoryNotifications() {
	const told: Told[] = [];
	const settings = new Map<string, NotificationSettings>();
	const owners = new Map<string, Omit<Device, 'unread'> & { id: string }>();
	let lastTurn: Promise<unknown> = Promise.resolve();

	const unreadOf = (accountId: string) =>
		told.filter((one) => one.recipientId === accountId && !one.isRead);

	const notices: Notices = {
		isRecent: async ({ type, actorId, recipientId }, minutes) =>
			told.some(
				(one) =>
					one.type === type &&
					one.actorId === actorId &&
					(!recipientId || one.recipientId === recipientId) &&
					one.minutesAgo < minutes
			),
		settingsOf: async (accountIds) =>
			new Map([...settings].filter(([id]) => accountIds.includes(id))),
		async add(notice, recipientIds) {
			for (const recipientId of recipientIds) {
				told.push({
					...notice,
					recipientId,
					minutesAgo: 0,
					isRead: false,
				});
			}
		},
	};

	const inbox: Inbox = {
		inTurn(_actorId, work) {
			const turn = lastTurn.then(() => work(notices));
			lastTurn = turn.catch(() => {});
			return turn;
		},
		unreadCount: async (accountId) => unreadOf(accountId).length,
		async markAllRead(accountId) {
			for (const one of unreadOf(accountId)) one.isRead = true;
		},
		settings: async (accountId) => settings.get(accountId) ?? null,
		async changeSettings(accountId, changes) {
			const current = settings.get(accountId) ?? DEFAULT_SETTINGS;
			settings.set(accountId, { ...current, ...changes });
		},
	};

	const devices: Devices = {
		of: async (accountIds) =>
			[...owners.values()]
				.filter(({ id }) => accountIds.includes(id))
				.map(({ id, ...device }) => ({
					...device,
					unread: unreadOf(id).length,
				})),
		async add(id, pushToken, language) {
			owners.set(pushToken, { id, pushToken, language });
		},
		async remove(accountId, pushToken) {
			if (owners.get(pushToken)?.id === accountId) {
				owners.delete(pushToken);
			}
		},
		async forget(pushTokens) {
			for (const pushToken of pushTokens) owners.delete(pushToken);
		},
	};

	/** As if everything had been told that long ago. */
	async function age(minutes: number) {
		for (const one of told) one.minutesAgo = minutes;
	}

	return { inbox, devices, age };
}
