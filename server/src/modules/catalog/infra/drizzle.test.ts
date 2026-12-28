import { sql } from 'drizzle-orm';

import type { Database } from '../../../database/database';
import { createTestDatabase } from '../../../database/test-database';
import { createTestFiles } from '../../../test-api';
import { createDrizzleReferences } from './drizzle-references';
import { createDrizzleSearchCount } from './drizzle-search-count';
import { itBehavesLikeReferences } from './references.contract';
import { products, sourceCalls } from './schema';
import { itBehavesLikeASearchCount } from './search-count.contract';

let database: Database;

beforeAll(async () => {
	database = await createTestDatabase();
});

describe('Drizzle references', () => {
	itBehavesLikeReferences(async () => {
		await database.delete(products);
		return createDrizzleReferences({ database, files: createTestFiles() });
	});
});

describe('Drizzle search count', () => {
	itBehavesLikeASearchCount(async (past) => {
		await database.delete(sourceCalls);
		for (const { daysAgo, searches } of past) {
			await database.insert(sourceCalls).values({
				day: sql`(now() at time zone 'utc')::date - ${daysAgo}::int`,
				calls: searches,
			});
		}
		return createDrizzleSearchCount(database);
	});
});
