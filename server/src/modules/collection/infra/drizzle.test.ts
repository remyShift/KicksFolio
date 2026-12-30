import { eq, sql } from 'drizzle-orm';

import {
	KAYANO,
	SAMBA,
} from '@/modules/collection/infra/wish-repository.contract';

import type { Database } from '../../../database/database';
import { createTestDatabase } from '../../../database/test-database';
import { createTestFiles } from '../../../test-api';
import { insertAccount, insertReference } from '../../../test-items';
import { users } from '../../account/infra/schema';
import { products } from '../../catalog/infra/schema';
import { itBehavesLikeClothes } from './clothes.contract';
import { createDrizzleClothes } from './drizzle-clothes';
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

describe('Drizzle clothes', () => {
	itBehavesLikeClothes(async () => {
		const files = createTestFiles();
		return {
			clothes: createDrizzleClothes({ database, files }),
			photos: createDrizzlePhotos(database),
			ada: await insertAccount(database),
			bob: await insertAccount(database),
			urlOf: files.urlOf,
		};
	});
});

it('names the photo that an item gets while it is removed', async () => {
	const files = createTestFiles();
	const items = createDrizzleItems({ database, files });
	await insertReference(database, SAMBA);
	const ada = await insertAccount(database);
	const id = crypto.randomUUID();
	await items.save(ada, id, {
		condition: 8,
		status: 'rocking',
		pricePaid: null,
		estimatedValue: null,
		note: null,
		details: {
			referenceId: SAMBA.id,
			size: { EU: 42, US: 8.5 },
			hasOriginalBox: true,
			isDeadstock: false,
		},
	});
	const photo = { id: crypto.randomUUID(), path: 'photos/late.jpg' };
	await createDrizzlePhotos(database).add(ada, photo);

	const removed = await database.transaction(async (transaction) => {
		await createDrizzleItems({ database: transaction, files }).claim(
			ada,
			id
		);
		const removal = items.remove(ada, id);
		// Until the removal waits for the item that this transaction holds.
		await vi.waitFor(async () => {
			const { rows } = await database.execute(
				sql`select 1 from pg_stat_activity
					where datname = current_database() and wait_event_type = 'Lock'`
			);
			expect(rows).toHaveLength(1);
		});
		await createDrizzlePhotos(transaction).attach(ada, id, [photo.id]);
		return { removal };
	});

	expect(await removed.removal).toEqual([photo.path]);
});

it('keeps no name of its own for an item that has the one of the catalogue', async () => {
	const items = createDrizzleItems({ database, files: createTestFiles() });
	await insertReference(database, SAMBA);
	const ada = await insertAccount(database);

	await items.save(ada, crypto.randomUUID(), {
		condition: 8,
		status: 'rocking',
		pricePaid: null,
		estimatedValue: null,
		note: null,
		details: {
			referenceId: SAMBA.id,
			modelName: SAMBA.model,
			size: { EU: 42, US: 8.5 },
			hasOriginalBox: true,
			isDeadstock: false,
		},
	});
	await database.update(products).set({ model: 'Samba Original' });

	const [item] = await items.list(ada);
	expect(item!.details.reference.model).toBe('Samba Original');
});
