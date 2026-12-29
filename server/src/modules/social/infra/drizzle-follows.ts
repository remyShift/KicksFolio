import { and, eq } from 'drizzle-orm';

import { type Database, violatedConstraint } from '../../../database/database';
import { BusinessError } from '../../../kernel/business-error';
import type { Follows } from '../domain/follows';
import { follows } from './schema';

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
				const constraint = violatedConstraint(error);
				if (constraint === 'follows_followed_id_profiles_user_id_fk') {
					throw new BusinessError('not_found', 'No such collector.');
				}
				if (constraint === 'follows_follower_id_profiles_user_id_fk') {
					throw new BusinessError(
						'not_found',
						'Choose a username first.'
					);
				}
				if (constraint === 'follows_not_oneself') {
					throw new BusinessError(
						'invalid',
						'Nobody follows themselves.'
					);
				}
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
