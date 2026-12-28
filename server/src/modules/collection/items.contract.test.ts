import type { Item } from '@/modules/collection/domain/item';
import { createHttpItems } from '@/modules/collection/infra/http-items';
import { itBehavesLikeAnItemRepository } from '@/modules/collection/infra/item-repository.contract';
import { createServer } from '@/platform/server';

import type { Database } from '../../database/database';
import { createTestDatabase } from '../../database/test-database';
import { createTestFiles, JPEG, startApi } from '../../test-api';
import { insertItem } from '../../test-items';
import { users } from '../account/schema';
import { brands, products } from '../catalog/schema';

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
				if (item.ownerId === name)
					await insertItem(
						database,
						{ ...item, ownerId: id },
						FILES_URL
					);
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
