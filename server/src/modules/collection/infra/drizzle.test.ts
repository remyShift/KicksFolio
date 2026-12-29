import { eq, sql } from 'drizzle-orm';

import {
	KAYANO,
	SAMBA,
} from '@/modules/collection/infra/wish-repository.contract';

import type { Database } from '../../../database/database';
import { createTestDatabase } from '../../../database/test-database';
import { createTestFiles } from '../../../test-api';
import { insertAccount, insertReference } from '../../../test-items';
import { users } from '../../account/schema';
import { products } from '../../catalog/infra/schema';
import { createDrizzleItems } from './drizzle-items';
import { createDrizzlePhotos } from './drizzle-photos';
import { createDrizzleWishes } from './drizzle-wishes';
import { itBehavesLikeItems } from './items.contract';
import { itemPhotos } from './schema';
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

describe('Drizzle items and photos', () => {
	itBehavesLikeItems(async () => {
		const files = createTestFiles();
		await insertReference(database, SAMBA);
		await insertReference(database, KAYANO);
		return {
			items: createDrizzleItems({ database, files }),
			photos: createDrizzlePhotos(database),
			ada: await insertAccount(database),
			bob: await insertAccount(database),
			urlOf: files.urlOf,
			async age(photoId, hours) {
				await database
					.update(itemPhotos)
					.set({
						receivedAt: sql`now() - make_interval(hours => ${hours}::int)`,
					})
					.where(eq(itemPhotos.id, photoId));
			},
		};
	});
});
