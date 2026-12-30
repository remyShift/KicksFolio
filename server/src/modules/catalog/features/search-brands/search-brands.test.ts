import { randomUUID } from 'node:crypto';

import type { Database } from '../../../../database/database';
import { createTestDatabase } from '../../../../database/test-database';
import { startApi } from '../../../../test-api';
import { findBrand } from '../../domain/brands';
import { createDrizzleBrands } from '../../infra/drizzle-brands';

let database: Database;

beforeAll(async () => {
	database = await createTestDatabase();
});

describe('the brands of the catalogue', () => {
	it('are each found by their own name', async () => {
		const known = await createDrizzleBrands(database).list();

		expect(known.map(({ name }) => findBrand(known, name))).toEqual(known);
	});
});

describe('searching a brand', () => {
	it('finds it by its first letters', async () => {
		const api = await startApi(database);
		const cookie = await api.signUp('ada@example.com');

		const response = await api.call('/v1/brands?search=conv', { cookie });

		expect(await response.json()).toEqual([{ id: 3, name: 'Converse' }]);
	});

	it.each([
		'Uniqlo',
		'Kiabi',
		'Carhartt WIP',
		'Patagonia',
		'Thisisneverthat',
	])('finds %s, a brand of clothes', async (name) => {
		const api = await startApi(database);
		const cookie = await api.signUp(`${randomUUID()}@example.com`);

		const response = await api.call(
			`/v1/brands?search=${encodeURIComponent(name)}`,
			{ cookie }
		);

		expect(await response.json()).toContainEqual({
			id: expect.any(Number),
			name,
		});
	});
});
