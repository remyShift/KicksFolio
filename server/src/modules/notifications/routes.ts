import { and, eq, isNull, sql } from 'drizzle-orm';
import { z } from 'zod';

import {
	type NotificationSettings,
	PUSH_LANGUAGES,
} from '@/modules/notifications/domain/notifications';

import type { Database } from '../../database/database';
import type { Route } from '../../http/route';
import { parse } from '../../http/validation';
import { devices, notifications, notificationSettings } from './schema';

const settingsChanges = z
	.strictObject({ newItems: z.boolean(), newFollowers: z.boolean() })
	.partial()
	.refine((changes) => Object.keys(changes).length > 0);

const deviceAddress = z.object({
	pushToken: z.string().regex(/^Expo(nent)?PushToken\[[\w-]{1,100}\]$/),
});

const deviceSchema = z.object({ language: z.enum(PUSH_LANGUAGES) });

export function notificationRoutes({
	database,
}: {
	database: Database;
}): Route[] {
	const unreadBy = (accountId: string) =>
		and(
			eq(notifications.recipientId, accountId),
			isNull(notifications.readAt)
		);

	return [
		{
			method: 'get',
			path: '/notifications/unread-count',
			access: 'account',
			handle: async (_req, res, account) => {
				res.json({
					count: await database.$count(
						notifications,
						unreadBy(account.id)
					),
				});
			},
		},
		{
			method: 'post',
			path: '/notifications/read',
			access: 'account',
			handle: async (_req, res, account) => {
				await database
					.update(notifications)
					.set({ readAt: sql`now()` })
					.where(unreadBy(account.id));
				res.status(204).end();
			},
		},
		{
			method: 'get',
			path: '/me/notification-settings',
			access: 'account',
			handle: async (_req, res, account) => {
				const [settings] = await database
					.select({
						newItems: notificationSettings.newItems,
						newFollowers: notificationSettings.newFollowers,
					})
					.from(notificationSettings)
					.where(eq(notificationSettings.userId, account.id));
				res.json(
					settings ??
						({
							newItems: true,
							newFollowers: true,
						} satisfies NotificationSettings)
				);
			},
		},
		{
			method: 'patch',
			path: '/me/notification-settings',
			access: 'account',
			handle: async (req, res, account) => {
				const changes = parse(settingsChanges, req.body);
				await database
					.insert(notificationSettings)
					.values({ userId: account.id, ...changes })
					.onConflictDoUpdate({
						target: notificationSettings.userId,
						set: changes,
					});
				res.status(204).end();
			},
		},
		{
			method: 'put',
			path: '/devices/:pushToken',
			access: 'account',
			limit: { calls: 60, seconds: 3600 },
			handle: async (req, res, account) => {
				const { pushToken } = parse(deviceAddress, req.params);
				const device = {
					userId: account.id,
					...parse(deviceSchema, req.body),
				};
				await database
					.insert(devices)
					.values({ pushToken, ...device })
					.onConflictDoUpdate({
						target: devices.pushToken,
						set: device,
					});
				res.status(204).end();
			},
		},
		{
			method: 'delete',
			path: '/devices/:pushToken',
			access: 'account',
			handle: async (req, res, account) => {
				const { pushToken } = parse(deviceAddress, req.params);
				await database
					.delete(devices)
					.where(
						and(
							eq(devices.pushToken, pushToken),
							eq(devices.userId, account.id)
						)
					);
				res.status(204).end();
			},
		},
	];
}
