import type { Route } from '../../../../http/route';
import type { Inbox } from '../../domain/inbox';

export const readNotificationsRoutes = (inbox: Inbox): Route[] => [
	{
		method: 'get',
		path: '/notifications/unread-count',
		access: 'account',
		handle: async (_req, res, account) => {
			res.json({ count: await inbox.unreadCount(account.id) });
		},
	},
	{
		method: 'post',
		path: '/notifications/read',
		access: 'account',
		handle: async (_req, res, account) => {
			await inbox.markAllRead(account.id);
			res.status(204).end();
		},
	},
];
