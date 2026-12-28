import { randomUUID } from 'node:crypto';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';

import type { Database } from '../../database/database';
import { createTestDatabase } from '../../database/test-database';
import { FILES_URL, startApi } from '../../test-api';
import { users } from '../account/schema';
import { brands, products, sneakerDetails } from '../catalog/schema';

const SAMBA = randomUUID();
const KAYANO = randomUUID();

let database: Database;
let api: Awaited<ReturnType<typeof startApi>>;
let ada: string;

beforeAll(async () => {
	database = await createTestDatabase();
	await database.insert(brands).values([
		{ id: 2, name: 'Adidas' },
		{ id: 7, name: 'Asics' },
	]);
	await database.insert(products).values([
		{
			id: SAMBA,
			brandId: 2,
			model: 'Samba OG',
			description: 'White and black',
			imagePath: 'sneakers-reference/samba og.png',
		},
		{
			id: KAYANO,
			brandId: 7,
			model: 'Gel-Kayano 14',
			imageUrl: 'https://images.example.com/kayano.jpg',
		},
	]);
	await database.insert(sneakerDetails).values([
		{ productId: SAMBA, sku: 'B75806', gender: 'men' },
		{ productId: KAYANO, gender: 'women' },
	]);
});

beforeEach(async () => {
	await database.delete(users);
	api = await startApi(database);
	ada = await api.signUp('ada@example.com');
});

const list = async (cookie: string) =>
	(await api.call('/v1/wishes', { cookie })).json();
const change = async (method: string, id: string, cookie = ada) =>
	(await api.call(`/v1/wishes/${id}`, { method, cookie })).status;

describe('my wishes', () => {
	it('are the references I added, most recent first', async () => {
		expect(await list(ada)).toEqual([]);

		expect(await change('PUT', SAMBA)).toBe(204);
		expect(await change('PUT', KAYANO)).toBe(204);

		expect(await list(ada)).toEqual([
			{
				addedAt: expect.stringMatching(/Z$/),
				reference: {
					id: KAYANO,
					brand: { id: 7, name: 'Asics' },
					model: 'Gel-Kayano 14',
					sku: null,
					gender: 'women',
					description: null,
					imageUrl: 'https://images.example.com/kayano.jpg',
				},
			},
			{
				addedAt: expect.stringMatching(/Z$/),
				reference: {
					id: SAMBA,
					brand: { id: 2, name: 'Adidas' },
					model: 'Samba OG',
					sku: 'B75806',
					gender: 'men',
					description: 'White and black',
					imageUrl: `${FILES_URL}/sneakers-reference/samba%20og.png`,
				},
			},
		]);
	});

	it('accept the same change twice', async () => {
		await change('PUT', SAMBA);
		expect(await change('PUT', SAMBA)).toBe(204);
		expect(await list(ada)).toHaveLength(1);

		await change('DELETE', SAMBA);
		expect(await change('DELETE', SAMBA)).toBe(204);
		expect(await list(ada)).toEqual([]);
	});

	it('are not those of someone else', async () => {
		const bob = await api.signUp('bob@example.com');
		await change('PUT', SAMBA);

		expect(await list(bob)).toEqual([]);
		await change('DELETE', SAMBA, bob);

		expect(await list(ada)).toHaveLength(1);
	});

	it('refuse a reference that does not exist', async () => {
		expect(await change('PUT', randomUUID())).toBe(404);
		expect(await change('PUT', 'not-an-id')).toBe(400);
	});
});
