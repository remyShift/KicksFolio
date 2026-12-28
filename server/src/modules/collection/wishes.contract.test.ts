import { randomUUID } from 'node:crypto';

import { createHttpWishes } from '@/modules/collection/infra/http-wishes';
import {
	itBehavesLikeAWishRepository,
	KAYANO,
	SAMBA,
} from '@/modules/collection/infra/wish-repository.contract';
import { createServer } from '@/platform/server';

import type { Database } from '../../database/database';
import { createTestDatabase } from '../../database/test-database';
import { startApi } from '../../test-api';
import { users } from '../account/schema';
import { brands, products, sneakerDetails } from '../catalog/schema';

let database: Database;

beforeAll(async () => {
	database = await createTestDatabase();
	for (const { id, brand, model, description, imageUrl, sku, gender } of [
		SAMBA,
		KAYANO,
	]) {
		if (!brand || !gender) throw new Error('Required by the database');
		await database.insert(brands).values(brand);
		await database
			.insert(products)
			.values({ id, brandId: brand.id, model, description, imageUrl });
		await database
			.insert(sneakerDetails)
			.values({ productId: id, sku, gender });
	}
});

async function start() {
	await database.delete(users);
	const api = await startApi(database);
	const wishesOf = (cookie: string | null) =>
		createHttpWishes(
			createServer({ url: api.url, readCookie: () => cookie })
		);
	return { api, wishesOf };
}

describe('HTTP wishes', () => {
	itBehavesLikeAWishRepository(async () => {
		const { api, wishesOf } = await start();
		// One phone has one session. Here each account has its own.
		const phones = {
			ada: wishesOf(await api.signUp('ada@example.com')),
			bob: wishesOf(await api.signUp('bob@example.com')),
		};
		const phoneOf = (accountId: string) =>
			phones[accountId as keyof typeof phones];

		return {
			accountId: 'ada',
			otherAccountId: 'bob',
			wishes: {
				list: (id) => phoneOf(id).list(id),
				add: (id, referenceId) => phoneOf(id).add(id, referenceId),
				remove: (id, referenceId) =>
					phoneOf(id).remove(id, referenceId),
			},
		};
	});

	it('fail with the error of the server', async () => {
		const { api, wishesOf } = await start();
		const ada = wishesOf(await api.signUp('ada@example.com'));

		await expect(ada.add('ada', randomUUID())).rejects.toMatchObject({
			code: 'not_found',
		});
		await expect(wishesOf(null).list('ada')).rejects.toMatchObject({
			code: 'unauthenticated',
		});
	});
});
