import { eq } from 'drizzle-orm';
import type { Pool } from 'pg';
import { beforeEach, describe, expect, it } from 'vitest';

import type { Database } from '../src/database/database';
import { brands, products, sneakerDetails } from '../src/database/schema';
import {
	createEmptyDatabase,
	createTestDatabase,
} from '../src/database/test-database';
import { importFromSupabase } from './import-supabase';

const STORAGE = 'https://old.supabase.co/storage/v1/object/public';

const sneakerId = (n: number) => `10000000-0000-4000-8000-00000000000${n}`;

/** The columns the import reads, with the types they have in Supabase. */
const OLD_TABLES = `
	create table brands (id integer primary key, name varchar not null);
	create table sneakers (
		id uuid primary key, brand_id integer, model varchar not null,
		description text, sku varchar, gender text not null, image jsonb,
		created_at timestamptz not null default '2025-01-02T03:04:05Z'
	);
`;

let source: Pool;
let target: Database;

beforeEach(async () => {
	source = (await createEmptyDatabase()).$client;
	await source.query(OLD_TABLES);
	await source.query("insert into brands values (1, 'Nike'), (10, 'Other')");
	await givenSneaker(1);

	target = await createTestDatabase();
});

async function givenSneaker(n: number, values: Record<string, unknown> = {}) {
	const row = {
		id: sneakerId(n),
		brand_id: 1,
		model: 'Air Max 90',
		gender: 'men',
		...values,
	};
	const columns = Object.keys(row);
	const parameters = columns.map((_, index) => `$${index + 1}`);
	await source.query(
		`insert into sneakers (${columns.join(', ')}) values (${parameters.join(', ')})`,
		Object.values(row)
	);
}

const run = () => importFromSupabase(source, target);

describe('the catalogue', () => {
	it('keeps the ids, the brands and the dates', async () => {
		expect(await run()).toEqual({ brands: 2, products: 1 });

		const [product] = await target.select().from(products);
		expect(product).toMatchObject({
			id: sneakerId(1),
			brandId: 1,
			model: 'Air Max 90',
			createdAt: new Date('2025-01-02T03:04:05Z'),
		});
	});

	const stored = { uri: `${STORAGE}/sneakers-reference/air%20max.png` };
	const storedPath = {
		imagePath: 'sneakers-reference/air max.png',
		imageUrl: null,
	};
	it.each([
		['an object', JSON.stringify({ id: 'a', ...stored }), storedPath],
		[
			'JSON encoded twice',
			JSON.stringify(JSON.stringify({ id: 'a', ...stored })),
			storedPath,
		],
		[
			'JSON encoded twice, without an id',
			JSON.stringify(JSON.stringify(stored)),
			storedPath,
		],
		[
			'a picture hosted elsewhere',
			JSON.stringify({
				id: 'a',
				uri: 'https://images.example.com/a.jpg',
			}),
			{ imagePath: null, imageUrl: 'https://images.example.com/a.jpg' },
		],
		['nothing', null, { imagePath: null, imageUrl: null }],
	])('reads an image written as %s', async (_, image, expected) => {
		await givenSneaker(2, { image });

		await run();

		const [product] = await target
			.select()
			.from(products)
			.where(eq(products.id, sneakerId(2)));
		expect(product).toMatchObject(expected);
	});

	it('turns an empty SKU and an empty description into null', async () => {
		await givenSneaker(2, { sku: '', description: '' });

		await run();

		const [details] = await target
			.select()
			.from(sneakerDetails)
			.where(eq(sneakerDetails.productId, sneakerId(2)));
		const [product] = await target
			.select()
			.from(products)
			.where(eq(products.id, sneakerId(2)));
		expect(details).toMatchObject({ sku: null });
		expect(product).toMatchObject({ description: null });
	});
});

it.each([
	'https://old.supabase.co/a.jpg',
	'{"url":"https://old.supabase.co/a.jpg"}',
	'',
])('writes nothing when a picture is written as "%s"', async (image) => {
	await givenSneaker(2, { image: JSON.stringify(image) });

	await expect(run()).rejects.toThrow('An image has an unknown shape.');
	expect(await target.$count(products)).toBe(0);
	expect(await target.$count(brands)).toBe(10);
});

it('refuses to run twice', async () => {
	await run();

	await expect(run()).rejects.toThrow('The new catalogue is not empty.');
	expect(await target.$count(products)).toBe(1);
});
