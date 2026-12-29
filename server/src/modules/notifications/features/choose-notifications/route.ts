import { z } from 'zod';

import type { Route } from '../../../../http/route';
import { parse } from '../../../../http/validation';
import type { Inbox } from '../../domain/inbox';
import { DEFAULT_SETTINGS } from '../../domain/notice';

const changesSchema = z
	.strictObject({ newItems: z.boolean(), newFollowers: z.boolean() })
	.partial()
	.refine((changes) => Object.keys(changes).length > 0);

export const chooseNotificationsRoutes = (inbox: Inbox): Route[] => [
	{
		method: 'get',
		path: '/me/notification-settings',
		access: 'account',
		handle: async (_req, res, account) => {
			res.json((await inbox.settings(account.id)) ?? DEFAULT_SETTINGS);
		},
	},
	{
		method: 'patch',
		path: '/me/notification-settings',
		access: 'account',
		handle: async (req, res, account) => {
			await inbox.changeSettings(
				account.id,
				parse(changesSchema, req.body)
			);
			res.status(204).end();
		},
	},
];
