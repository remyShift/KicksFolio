import { gt, sql } from 'drizzle-orm';

import type { Database } from '../../database/database';
import { countIn } from '../../http/rate-limit';
import { type KicksDb, unavailable } from './kicksdb';
import { kicksDbCalls } from './schema';

/** The free plan gives 1,000. The rest covers simultaneous calls. */
export const MONTHLY_CALLS = 900;

/** For one account, since everyone shares the calls of the month. */
export const DAILY_CALLS = { calls: 100, seconds: 86_400 };

/** Counts this search, and says whether the account still had the right to it. */
export const mayAskKicksDb = (database: Database, accountId: string) =>
	countIn(database, `${accountId}|kicksdb`, DAILY_CALLS);

/**
 * Stops asking KicksDB before its quota ends. It counts the last 31 days rather than the
 * calendar month, since the month of the plan can start on any day.
 */
export function withMonthlyLimit(
	kicksDb: KicksDb,
	database: Database
): KicksDb {
	async function countCall() {
		const today = sql`(now() at time zone 'utc')::date`;
		const [month] = await database
			.select({
				calls: sql`coalesce(sum(${kicksDbCalls.calls}), 0)`.mapWith(
					Number
				),
			})
			.from(kicksDbCalls)
			.where(gt(kicksDbCalls.day, sql`${today} - 31`));
		if (month!.calls >= MONTHLY_CALLS) {
			console.error('The monthly limit of calls to KicksDB is reached.');
			throw unavailable();
		}

		await database
			.insert(kicksDbCalls)
			.values({ day: today, calls: 1 })
			.onConflictDoUpdate({
				target: kicksDbCalls.day,
				set: { calls: sql`${kicksDbCalls.calls} + 1` },
			});
	}

	return {
		bySku: async (sku) => {
			await countCall();
			return kicksDb.bySku(sku);
		},
		byBarcode: async (barcode) => {
			await countCall();
			return kicksDb.byBarcode(barcode);
		},
		byName: async (name) => {
			await countCall();
			return kicksDb.byName(name);
		},
	};
}
