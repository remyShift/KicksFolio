import { eq } from 'drizzle-orm';

import type { Database } from '../../../database/database';
import { follows } from './schema';

export const readFollowersIn =
	(database: Database) => async (accountId: string) => {
		const followers = await database
			.select({ id: follows.followerId })
			.from(follows)
			.where(eq(follows.followedId, accountId));
		return followers.map(({ id }) => id);
	};
