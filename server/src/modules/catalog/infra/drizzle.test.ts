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
