import { sql } from 'drizzle-orm';

import type { CountWithin } from '../kernel/limit';
import { rateLimits } from '../modules/account/infra/schema';
import type { Database } from './database';

/**
 * In the database, because each instance of a serverless function has its own memory.
 *
 * `lastRequest` is the end of the window, not its start: Better Auth shares the table and
 * deletes the rows whose `lastRequest` is over a minute old, so ours last until they end.
 */
export function createCountWithin(database: Database): CountWithin {
	return async (key, { calls, seconds }) => {
		const now = Date.now();
		const end = now + seconds * 1000;
		const isOver = sql`${rateLimits.lastRequest} <= ${now}`;

		// One statement, so that simultaneous calls are all counted.
		const [counter] = await database
			.insert(rateLimits)
			.values({ key: `v1|${key}`, count: 1, lastRequest: end })
			.onConflictDoUpdate({
				target: rateLimits.key,
				set: {
					count: sql`case when ${isOver} then 1 else ${rateLimits.count} + 1 end`,
					lastRequest: sql`case when ${isOver} then ${end} else ${rateLimits.lastRequest} end`,
				},
			})
			.returning({ count: rateLimits.count });
		return counter!.count <= calls;
	};
}
