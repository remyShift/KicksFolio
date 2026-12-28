import type { Item } from '@/modules/collection/domain/item';
import { createHttpItems } from '@/modules/collection/infra/http-items';
import { itBehavesLikeAnItemRepository } from '@/modules/collection/infra/item-repository.contract';
import { createServer } from '@/platform/server';

import type { Database } from '../../database/database';
import { createTestDatabase } from '../../database/test-database';
import { createTestFiles, JPEG, startApi } from '../../test-api';
import { users } from '../account/schema';
import { brands, products, sneakerDetails } from '../catalog/schema';
import { collectionItems, itemPhotos, sneakerItemDetails } from './schema';

/** Where the pictures of the contract are. */
const FILES_URL = 'https://images.test';

let database: Database;

beforeAll(async () => {
	database = await createTestDatabase();
	await database.insert(brands).values([
		{ id: 1, name: 'Nike' },
		{ id: 2, name: 'Adidas' },
		{ id: 6, name: 'Jordan' },
	]);
});

async function insertItem(item: Item, ownerId: string) {
	const { reference, size, ...sneaker } = item.details;
	const { brand, gender, sku, imageUrl, model, description } = reference;
	if (!brand || !gender) throw new Error('Required by the database');
	await database.insert(products).values({
		id: reference.id,
		brandId: brand.id,
		model,
		description,
		imageUrl,
	});
	await database
		.insert(sneakerDetails)
		.values({ productId: reference.id, sku, gender });
	await database.insert(collectionItems).values({
		...item,
		ownerId,
		productId: reference.id,
		addedAt: new Date(item.addedAt),
	});
	await database.insert(sneakerItemDetails).values({
		itemId: item.id,
		sizeEu: size.EU,
		sizeUs: size.US,
		...sneaker,
	});
	for (const [position, { id, url }] of item.photos.entries()) {
		const path = url.replace(`${FILES_URL}/`, '');
		await database
			.insert(itemPhotos)
			.values({ id, ownerId, itemId: item.id, path, position });
	}
}

describe('HTTP items', () => {
	itBehavesLikeAnItemRepository(async (items) => {
		await database.delete(users);
		await database.delete(products);
		const api = await startApi(database, {
			files: createTestFiles(FILES_URL),
		});

		// One phone has one session. Here each account of the contract has its own.
		const signIn = async (name: string) => {
			const cookie = await api.signUp(`${name}@example.com`);
			const { id } = await (await api.call('/v1/me', { cookie })).json();
			for (const item of items) {
				if (item.ownerId === name) await insertItem(item, id);
			}
			const phone = createHttpItems(
				createServer({ url: api.url, readCookie: () => cookie }),
				async () => new Uint8Array(JPEG).buffer
			);
			// The database chose the id of the account, the contract calls it by its name.
			const rename = (item: Item) => {
				expect(item.ownerId).toBe(id);
				return { ...item, ownerId: name };
			};
			return { phone, rename };
		};
		const accounts = new Map([
			['me', await signIn('me')],
			['someone-else', await signIn('someone-else')],
			['nobody', await signIn('nobody')],
		]);
		const accountOf = (name: string) => accounts.get(name)!;

		return {
			async ownedBy(name) {
				const { phone, rename } = accountOf(name);
				return (await phone.ownedBy(name)).map(rename);
			},
			async add(name, item) {
				const { phone, rename } = accountOf(name);
				return rename(await phone.add(name, item));
			},
			async save(name, item) {
				const { phone, rename } = accountOf(name);
				return rename(await phone.save(name, item));
			},
			remove: (name, itemId) =>
				accountOf(name).phone.remove(name, itemId),
		};
	});
});
