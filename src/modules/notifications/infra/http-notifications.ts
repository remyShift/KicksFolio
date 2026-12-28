import type { Server } from '@/platform/server';

import type {
	Notifications,
	NotificationSettings,
} from '../domain/notifications';

const SETTINGS = '/v1/me/notification-settings';
const device = (token: string) => `/v1/devices/${encodeURIComponent(token)}`;

/** The server knows the account from the session, so the `accountId` received here is not sent. */
export function createHttpNotifications(server: Server): Notifications {
	return {
		async unreadCount() {
			const { count } = await server.call<{ count: number }>(
				'GET',
				'/v1/notifications/unread-count'
			);
			return count;
		},
		markAllRead: () => server.call('POST', '/v1/notifications/read'),
		settings: () => server.call<NotificationSettings>('GET', SETTINGS),
		changeSettings: (_accountId, changes) =>
			server.call('PATCH', SETTINGS, changes),
		addDevice: (_accountId, pushToken, language) =>
			server.call('PUT', device(pushToken), { language }),
		removeDevice: (_accountId, pushToken) =>
			server.call('DELETE', device(pushToken)),
	};
}
