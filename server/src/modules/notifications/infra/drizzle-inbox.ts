import { and, eq, gt, inArray, isNull, sql } from 'drizzle-orm';

import type { Database, Transaction } from '../../../database/database';
import type { Inbox, Notices } from '../domain/inbox';
import { notifications, notificationSettings } from './schema';

const noticesIn = (transaction: Transaction): Notices => ({
	async isRecent({ type, actorId, recipientId }, minutes) {
		const count = await transaction.$count(
			notifications,
			and(
				eq(notifications.actorId, actorId),
				recipientId
					? eq(notifications.recipientId, recipientId)
					: undefined,
				eq(notifications.type, type),
				gt(
					notifications.createdAt,
					sql`now() - make_interval(mins => ${minutes}::int)`
				)
			)
		);
		return count > 0;
	},

	async settingsOf(accountIds) {
		const rows = await transaction
			.select()
			.from(notificationSettings)
			.where(inArray(notificationSettings.userId, accountIds));
		return new Map(
			rows.map(({ userId, ...settings }) => [userId, settings])
		);
	},

	async add(notice, recipientIds) {
		await transaction
			.insert(notifications)
			.values(
				recipientIds.map((recipientId) => ({ ...notice, recipientId }))
			);
	},
});

export function createDrizzleInbox(database: Database): Inbox {
	const unreadBy = (accountId: string) =>
		and(
			eq(notifications.recipientId, accountId),
			isNull(notifications.readAt)
		);

	return {
		inTurn: (actorId, work) =>
			database.transaction(async (transaction) => {
				await transaction.execute(
					sql`select pg_advisory_xact_lock(hashtext('notify'), hashtext(${actorId}))`
				);
				return work(noticesIn(transaction));
			}),

		unreadCount: (accountId) =>
			database.$count(notifications, unreadBy(accountId)),

		async markAllRead(accountId) {
			await database
				.update(notifications)
				.set({ readAt: sql`now()` })
				.where(unreadBy(accountId));
		},

		async settings(accountId) {
			const [settings] = await database
				.select({
					newItems: notificationSettings.newItems,
					newFollowers: notificationSettings.newFollowers,
				})
				.from(notificationSettings)
				.where(eq(notificationSettings.userId, accountId));
			return settings ?? null;
		},

		async changeSettings(accountId, changes) {
			await database
				.insert(notificationSettings)
				.values({ userId: accountId, ...changes })
				.onConflictDoUpdate({
					target: notificationSettings.userId,
					set: changes,
				});
		},
	};
}
