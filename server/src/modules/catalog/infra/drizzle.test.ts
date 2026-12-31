import { sql } from 'drizzle-orm';

import type { Database } from '../../../database/database';
import { createTestDatabase } from '../../../database/test-database';
import { createTestFiles } from '../../../test-api';
import { createDrizzleReferences } from './drizzle-references';
import { createDrizzleSearchCount } from './drizzle-search-count';
import { createDrizzleWaitingSearches } from './drizzle-waiting-searches';
import { itBehavesLikeReferences } from './references.contract';
import { products, sourceCalls, waitingSearches } from './schema';
import { itBehavesLikeASearchCount } from './search-count.contract';
import { itBehavesLikeWaitingSearches } from './waiting-searches.contract';

let database: Database;

beforeAll(async () => {
	database = await createTestDatabase();
});

describe('Drizzle references', () => {
	itBehavesLikeReferences(async () => {
		await database.delete(products);
		return createDrizzleReferences({ database, files: createTestFiles() });
	});

	it('claims nothing when the reference cannot be read', async () => {
		await database.delete(products);
		const references = createDrizzleReferences({
			database,
			files: createTestFiles(),
		});
		const id = await references.describe(
			{ brandId: 2, model: 'Gazelle', gender: 'men', description: null },
			null
		);

		await database.execute(sql`alter table brands rename to away`);
		await expect(references.claimPictureSearch(id)).rejects.toThrow();
		await database.execute(sql`alter table away rename to brands`);

		expect(await references.claimPictureSearch(id)).toMatchObject({ id });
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

describe('Drizzle waiting searches', () => {
	itBehavesLikeWaitingSearches(async () => {
		await database.delete(waitingSearches);
		return createDrizzleWaitingSearches(database);
	});

	it('forgets a search whose server stopped before its answer', async () => {
		await database.delete(waitingSearches);
		await database.insert(waitingSearches).values({
			wanted: { sku: 'TEST01-001' },
			addedAt: sql`now() - interval '1 minute'`,
		});
		const searches = createDrizzleWaitingSearches(database);

		await searches.add({ sku: 'TEST01-002' });

		expect(await searches.take(50)).toMatchObject([
			{ wanted: { sku: 'TEST01-002' } },
		]);
	});
});
