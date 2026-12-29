import { inArray, lte, sql } from 'drizzle-orm';

import type { CountWithin } from '../kernel/limit';
import { callCounts } from './call-counts';
import type { Database } from './database';

/** In the database, because each instance of a serverless function has its own memory. */
export function createCountWithin(database: Database): CountWithin {
	const forgetBefore = (now: Date) =>
		database.delete(callCounts).where(
			inArray(
				callCounts.key,
				database
					.select({ key: callCounts.key })
					.from(callCounts)
					.where(lte(callCounts.endsAt, now))
					// Two calls that clean at once never wait for each other.
					.for('update', { skipLocked: true })
			)
		);

	return async (key, { calls, seconds }) => {
		const now = new Date();
		const endsAt = new Date(now.getTime() + seconds * 1000);
		const isOver = lte(callCounts.endsAt, now);

		// One statement, so that simultaneous calls are all counted.
		const [counter] = await database
			.insert(callCounts)
			.values({ key, count: 1, endsAt })
			.onConflictDoUpdate({
				target: callCounts.key,
				set: {
					count: sql`case when ${isOver} then 1 else ${callCounts.count} + 1 end`,
					endsAt: sql`case when ${isOver} then excluded.ends_at else ${callCounts.endsAt} end`,
				},
			})
			.returning({ count: callCounts.count });
		if (counter!.count === 1) await forgetBefore(now);
		return counter!.count <= calls;
	};
}
