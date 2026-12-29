import { desc, gt, isNotNull, sql } from 'drizzle-orm';

import type { Database } from '../../../database/database';
import type { SearchCount } from '../domain/search-quota';
import { sourceCalls } from './schema';

const today = sql`(now() at time zone 'utc')::date`;

export function createDrizzleSearchCount(database: Database): SearchCount {
	return {
		async overLast(days) {
			const [total] = await database
				.select({
					calls: sql`coalesce(sum(${sourceCalls.calls}), 0)`.mapWith(
						Number
					),
				})
				.from(sourceCalls)
				.where(gt(sourceCalls.day, sql`${today} - ${days}::int`));
			return total!.calls;
		},

		async add() {
			await database
				.insert(sourceCalls)
				.values({ day: today, calls: 1 })
				.onConflictDoUpdate({
					target: sourceCalls.day,
					set: { calls: sql`${sourceCalls.calls} + 1` },
				});
		},

		async refuse() {
			const refusedAt = new Date();
			await database
				.insert(sourceCalls)
				.values({ day: today, calls: 0, refusedAt })
				.onConflictDoUpdate({
					target: sourceCalls.day,
					set: { refusedAt },
				});
		},

		async lastRefusal() {
			const [last] = await database
				.select({ refusedAt: sourceCalls.refusedAt })
				.from(sourceCalls)
				.where(isNotNull(sourceCalls.refusedAt))
				.orderBy(desc(sourceCalls.day))
				.limit(1);
			return last?.refusedAt ?? null;
		},
	};
}
