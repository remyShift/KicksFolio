import { gt, sql } from 'drizzle-orm';

import type { Database } from '../../database/database';
import { type KicksDb, unavailable } from './kicksdb';
import { kicksDbCalls } from './schema';

/** The free plan gives 1,000. The rest covers simultaneous calls. */
export const MONTHLY_CALLS = 900;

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
	};
}
