import type {
	Notifications,
	NotificationSettings,
} from '../domain/notifications';

const DEFAULTS: NotificationSettings = { newItems: true, newFollowers: true };

/** `follow` stands for someone who starts to follow this account. */
export function createMemoryNotifications(): Notifications & {
	follow(accountId: string): void;
} {
	const unread = new Map<string, number>();
	const settings = new Map<string, NotificationSettings>();
	const settingsOf = (accountId: string) =>
		settings.get(accountId) ?? DEFAULTS;

	return {
		unreadCount: async (accountId) => unread.get(accountId) ?? 0,
		markAllRead: async (accountId) => {
			unread.delete(accountId);
		},
		settings: async (accountId) => settingsOf(accountId),
		changeSettings: async (accountId, changes) => {
			settings.set(accountId, { ...settingsOf(accountId), ...changes });
		},
		// Nothing is pushed from memory.
		addDevice: async () => {},
		removeDevice: async () => {},
		follow(accountId) {
			if (!settingsOf(accountId).newFollowers) return;
			unread.set(accountId, (unread.get(accountId) ?? 0) + 1);
		},
	};
}
