import { and, eq, gt, inArray, isNull, or, sql } from 'drizzle-orm';

import type {
	PushData,
	PushLanguage,
} from '@/modules/notifications/domain/notifications';

import type { Database, Transaction } from '../../database/database';
import { profiles } from '../account/schema';
import { follows } from '../social/schema';
import type { SendPush } from './expo-push';
import { devices, notifications, notificationSettings } from './schema';

type Type = PushData['type'];

/** Neither fails: what the person did is already saved. */
export type Notifier = {
	itemAdded(ownerId: string): Promise<void>;
	followed(followerId: string, followedId: string): Promise<void>;
};

const TEXTS: Record<
	Type,
	Record<PushLanguage, (username: string) => { title: string; body: string }>
> = {
	item_added: {
		en: (username) => ({
			title: `New from ${username}`,
			body: `${username} added to their collection.`,
		}),
		fr: (username) => ({
			title: `Du nouveau chez ${username}`,
			body: `${username} a complété sa collection.`,
		}),
	},
	user_followed: {
		en: (username) => ({
			title: 'New follower',
			body: `${username} started following you.`,
		}),
		fr: (username) => ({
			title: 'Nouvel abonné',
			body: `${username} a commencé à vous suivre.`,
		}),
	},
};

const since = (interval: string) =>
	gt(notifications.createdAt, sql`now() - ${interval}::interval`);

export function createNotifier({
	database,
	sendPush,
}: {
	database: Database;
	sendPush: SendPush;
}): Notifier {
	/** Saves the notifications inside a lock, so that two calls at once do not both notify. */
	async function notify(
		type: Type,
		actorId: string,
		findRecipients: (transaction: Transaction) => Promise<string[]>
	) {
		try {
			const recipients = await database.transaction(
				async (transaction) => {
					await transaction.execute(
						sql`select pg_advisory_xact_lock(hashtext('notify'), hashtext(${actorId}))`
					);
					const ids = await findRecipients(transaction);
					if (ids.length > 0) {
						await transaction.insert(notifications).values(
							ids.map((recipientId) => ({
								recipientId,
								actorId,
								type,
							}))
						);
					}
					return ids;
				}
			);
			if (recipients.length > 0) await push(type, actorId, recipients);
		} catch (error) {
			console.error(error);
		}
	}

	async function push(type: Type, actorId: string, recipients: string[]) {
		const rows = await database
			.select({
				to: devices.pushToken,
				language: devices.language,
				username: profiles.username,
				// The app counts nothing: the number on its icon comes from here.
				badge: database.$count(
					notifications,
					and(
						eq(notifications.recipientId, devices.userId),
						isNull(notifications.readAt)
					)
				),
			})
			.from(devices)
			.innerJoin(profiles, eq(profiles.userId, actorId))
			.where(inArray(devices.userId, recipients));
		if (rows.length === 0) return;

		const gone = await sendPush(
			rows.map(({ to, language, username, badge }) => ({
				to,
				badge,
				...TEXTS[type][language](username),
				data: { type, accountId: actorId },
			}))
		);
		if (gone.length > 0) {
			await database
				.delete(devices)
				.where(inArray(devices.pushToken, gone));
		}
	}

	return {
		// Someone often adds several items in a row: the first one speaks for 15 minutes.
		itemAdded: (ownerId) =>
			notify('item_added', ownerId, async (transaction) => {
				const recent = await transaction.$count(
					notifications,
					and(
						eq(notifications.actorId, ownerId),
						eq(notifications.type, 'item_added'),
						since('15 minutes')
					)
				);
				if (recent > 0) return [];

				const followers = await transaction
					.select({ id: follows.followerId })
					.from(follows)
					.leftJoin(
						notificationSettings,
						eq(notificationSettings.userId, follows.followerId)
					)
					.where(
						and(
							eq(follows.followedId, ownerId),
							wants(notificationSettings.newItems)
						)
					);
				return followers.map(({ id }) => id);
			}),

		// Once a day at most, for someone who follows and unfollows again and again.
		followed: (followerId, followedId) =>
			notify('user_followed', followerId, async (transaction) => {
				const recent = await transaction.$count(
					notifications,
					and(
						eq(notifications.actorId, followerId),
						eq(notifications.recipientId, followedId),
						eq(notifications.type, 'user_followed'),
						since('1 day')
					)
				);
				if (recent > 0) return [];

				const refusals = await transaction.$count(
					notificationSettings,
					and(
						eq(notificationSettings.userId, followedId),
						eq(notificationSettings.newFollowers, false)
					)
				);
				return refusals > 0 ? [] : [followedId];
			}),
	};
}

/** Also true without a row. */
const wants = (setting: typeof notificationSettings.newItems) =>
	or(isNull(setting), eq(setting, true));
