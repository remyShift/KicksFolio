import { and, eq } from 'drizzle-orm';

import { type Database, violatedConstraint } from '../../../database/database';
import { BusinessError, type Refusal } from '../../../kernel/business-error';
import type { Follows } from '../domain/follows';
import { follows } from './schema';

/** What each constraint of the table refuses. */
const REFUSALS = new Map<
	ReturnType<typeof violatedConstraint>,
	[Refusal, message: string]
>([
	[
		'follows_followed_id_profiles_user_id_fk',
		['not_found', 'No such collector.'],
	],
	[
		'follows_follower_id_profiles_user_id_fk',
		['not_found', 'Choose a username first.'],
	],
	['follows_not_oneself', ['invalid', 'Nobody follows themselves.']],
]);

export function createDrizzleFollows(database: Database): Follows {
	return {
		async add(followerId, followedId) {
			try {
				const added = await database
					.insert(follows)
					.values({ followerId, followedId })
					.onConflictDoNothing()
					.returning({ id: follows.followedId });
				return added.length > 0;
			} catch (error) {
				const refusal = REFUSALS.get(violatedConstraint(error));
				if (refusal) throw new BusinessError(...refusal);
				throw error;
			}
		},

		async remove(followerId, followedId) {
			await database
				.delete(follows)
				.where(
					and(
						eq(follows.followerId, followerId),
						eq(follows.followedId, followedId)
					)
				);
		},

		async followersOf(accountId) {
			const followers = await database
				.select({ id: follows.followerId })
				.from(follows)
				.where(eq(follows.followedId, accountId));
			return followers.map(({ id }) => id);
		},
	};
}
