import { sql } from 'drizzle-orm';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { RUNNER } from '@/modules/catalog/domain/reference-search.fixtures';

import type { Database } from '../../database/database';
import { createTestDatabase } from '../../database/test-database';
import type { KicksDb } from './kicksdb';
import { MONTHLY_CALLS, withMonthlyLimit } from './kicksdb-limit';
import { kicksDbCalls } from './schema';

const answering: KicksDb = {
	bySku: async () => RUNNER,
	byBarcode: async () => RUNNER,
	byName: async () => [RUNNER],
};

let database: Database;
let kicksDb: KicksDb;

beforeAll(async () => {
	database = await createTestDatabase();
	kicksDb = withMonthlyLimit(answering, database);
});

beforeEach(async () => {
	vi.spyOn(console, 'error').mockImplementation(() => {});
	await database.delete(kicksDbCalls);
});

const givenCalls = (calls: number, daysAgo: number) =>
	database.insert(kicksDbCalls).values({
		day: sql`(now() at time zone 'utc')::date - ${daysAgo}::int`,
		calls,
	});

describe('the monthly limit of KicksDB', () => {
	it('counts every search, up to the limit', async () => {
		await givenCalls(MONTHLY_CALLS - 3, 30);

		expect(await kicksDb.bySku('TEST01-001')).toEqual(RUNNER);
		expect(await kicksDb.byBarcode('0123456789012')).toEqual(RUNNER);
		expect(await kicksDb.byName('Nike Test Runner 1')).toEqual([RUNNER]);

		const refused = { reason: 'search_unavailable' };
		await expect(kicksDb.bySku('TEST01-001')).rejects.toMatchObject(
			refused
		);
		await expect(kicksDb.byBarcode('0123456789012')).rejects.toMatchObject(
			refused
		);
		await expect(
			kicksDb.byName('Nike Test Runner 1')
		).rejects.toMatchObject(refused);
	});

	it('forgets the calls of more than 31 days ago', async () => {
		await givenCalls(MONTHLY_CALLS, 31);

		expect(await kicksDb.bySku('TEST01-001')).toEqual(RUNNER);
	});
});
