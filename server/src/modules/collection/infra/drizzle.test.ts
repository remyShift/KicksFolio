import type { Database } from '../../../database/database';
import { createTestDatabase } from '../../../database/test-database';
import { createTestFiles } from '../../../test-api';
import { insertAccount, insertReference } from '../../../test-items';
import { users } from '../../account/schema';
import { products } from '../../catalog/infra/schema';
import { createDrizzleWishes } from './drizzle-wishes';
import { itBehavesLikeWishes } from './wishes.contract';

let database: Database;

beforeAll(async () => {
	database = await createTestDatabase();
});

beforeEach(async () => {
	await database.delete(users);
	await database.delete(products);
});

describe('Drizzle wishes', () => {
	itBehavesLikeWishes(async (known) => {
		for (const reference of known) {
			await insertReference(database, reference);
		}
		return {
			wishes: createDrizzleWishes({ database, files: createTestFiles() }),
			accountId: await insertAccount(database),
			otherAccountId: await insertAccount(database),
		};
	});
});
