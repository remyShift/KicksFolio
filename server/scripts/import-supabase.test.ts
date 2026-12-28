import { eq } from 'drizzle-orm';
import type { Pool } from 'pg';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import type { Database } from '../src/database/database';
import {
	brands,
	collectionItems,
	itemPhotos,
	products,
	sneakerDetails,
	sneakerItemDetails,
	users,
	wishlistItems,
} from '../src/database/schema';
import {
	createEmptyDatabase,
	createTestDatabase,
} from '../src/database/test-database';
import { importFromSupabase } from './import-supabase';

const ME = '00000000-0000-4000-8000-000000000001';
const SOMEONE = '00000000-0000-4000-8000-000000000002';
const STORAGE = 'https://old.supabase.co/storage/v1/object/public';

const sneakerId = (n: number) => `10000000-0000-4000-8000-00000000000${n}`;
const itemId = (n: number) => `20000000-0000-4000-8000-00000000000${n}`;

/** The columns the import reads, with the types they have in Supabase. */
const OLD_TABLES = `
	create table users (id uuid primary key, email varchar(255) not null);
	create table brands (id integer primary key, name varchar not null);
	create table statuses (id integer primary key, name varchar not null);
	create table sneakers (
		id uuid primary key, brand_id integer, model varchar not null,
		description text, sku varchar, gender text not null, image jsonb,
		created_at timestamptz not null default '2025-01-02T03:04:05Z'
	);
	create table collections (
		id uuid primary key, user_id uuid not null, sneaker_id uuid not null,
		condition integer not null, status_id integer,
		price_paid numeric, estimated_value numeric,
		size_eu numeric not null, size_us numeric not null,
		og_box boolean, ds boolean, images text[] default '{}',
		created_at timestamptz not null default '2025-01-02T03:04:05Z'
	);
	create table wishlists (
		user_id uuid, sneaker_id uuid,
		created_at timestamp not null default '2025-01-02 03:04:05'
	);
`;

let source: Pool;
let target: Database;

beforeEach(async () => {
	source = (await createEmptyDatabase()).$client;
	await source.query(OLD_TABLES);
	await source.query(`
		insert into users values
			('${ME}', 'Me@old.example.com'), ('${SOMEONE}', 'someone@example.com');
		insert into brands values (1, 'Nike'), (10, 'Other');
		insert into statuses values (1, 'rocking'), (2, 'selling'), (3, 'stocking');
	`);
	await givenSneaker(1);

	target = await createTestDatabase();
	await target
		.insert(users)
		.values({ name: 'Me', email: 'me@new.example.com' });
});

async function givenSneaker(n: number, values: Record<string, unknown> = {}) {
	await insert('sneakers', {
		id: sneakerId(n),
		brand_id: 1,
		model: 'Air Max 90',
		gender: 'men',
		...values,
	});
}

async function givenItem(n: number, values: Record<string, unknown> = {}) {
	await insert('collections', {
		id: itemId(n),
		user_id: ME,
		sneaker_id: sneakerId(1),
		condition: 9,
		status_id: 1,
		size_eu: 42.5,
		size_us: 9,
		...values,
	});
}

async function insert(table: string, values: Record<string, unknown>) {
	const columns = Object.keys(values);
	const parameters = columns.map((_, index) => `$${index + 1}`);
	await source.query(
		`insert into ${table} (${columns.join(', ')}) values (${parameters.join(', ')})`,
		Object.values(values)
	);
}

const run = (to = 'me@new.example.com') =>
	importFromSupabase(source, target, { from: 'me@old.example.com', to });

describe('the catalogue', () => {
	it('keeps the ids, the brands and the dates', async () => {
		await run();

		const [product] = await target.select().from(products);
		expect(product).toMatchObject({
			id: sneakerId(1),
			brandId: 1,
			model: 'Air Max 90',
			createdAt: new Date('2025-01-02T03:04:05Z'),
		});
		expect(await target.$count(brands)).toBe(2);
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

describe('my collection', () => {
	it('goes to my new account, and nobody else is imported', async () => {
		await givenItem(1, { og_box: true, status_id: 2 });
		await givenItem(2);
		await givenItem(3, { user_id: SOMEONE });
		await insert('wishlists', { user_id: ME, sneaker_id: sneakerId(1) });
		await insert('wishlists', {
			user_id: SOMEONE,
			sneaker_id: sneakerId(1),
		});

		const imported = await run();

		expect(imported).toEqual({
			brands: 2,
			products: 1,
			items: 2,
			photos: 0,
			wishes: 1,
		});
		const [me] = await target.select().from(users);
		const [item] = await target
			.select()
			.from(collectionItems)
			.where(eq(collectionItems.id, itemId(1)));
		expect(item).toMatchObject({
			ownerId: me!.id,
			productId: sneakerId(1),
			condition: 9,
			status: 'selling',
		});
		const [details] = await target
			.select()
			.from(sneakerItemDetails)
			.where(eq(sneakerItemDetails.itemId, itemId(1)));
		expect(details).toEqual({
			itemId: itemId(1),
			sizeEu: 42.5,
			sizeUs: 9,
			hasOriginalBox: true,
			isDeadstock: false,
		});
		const [wish] = await target.select().from(wishlistItems);
		expect(wish).toEqual({
			ownerId: me!.id,
			productId: sneakerId(1),
			addedAt: new Date('2025-01-02T03:04:05Z'),
		});
	});

	it('forgets a price of 0 and rounds an estimate to cents', async () => {
		await givenItem(1, { price_paid: 0, estimated_value: 129.98765 });

		await run();

		const [item] = await target.select().from(collectionItems);
		expect(item).toMatchObject({ pricePaid: null, estimatedValue: 129.99 });
	});

	it('keeps the photos in their order', async () => {
		const photo = (name: string) =>
			JSON.stringify({
				id: name,
				type: 'image',
				uri: `${STORAGE}/sneakers/me/${name}.jpg`,
			});
		await givenItem(1, { images: [photo('b'), photo('a')] });
		await givenItem(2, { images: null });

		await run();

		const photos = await target
			.select({ path: itemPhotos.path, position: itemPhotos.position })
			.from(itemPhotos)
			.orderBy(itemPhotos.position);
		expect(photos).toEqual([
			{ path: 'sneakers/me/b.jpg', position: 0 },
			{ path: 'sneakers/me/a.jpg', position: 1 },
		]);
	});
});

describe('the import stops, and writes nothing,', () => {
	afterEach(async () => {
		expect(await target.$count(products)).toBe(0);
		expect(await target.$count(brands)).toBe(10);
	});

	it('when the new account does not exist', async () => {
		await expect(run('nobody@example.com')).rejects.toThrow(
			'The new account does not exist.'
		);
	});

	it.each([
		'https://old.supabase.co/a.jpg',
		'{"url":"https://old.supabase.co/a.jpg"}',
		'',
	])('when a photo is written as "%s"', async (photo) => {
		await givenItem(1, { images: [photo] });

		await expect(run()).rejects.toThrow('An image has an unknown shape.');
	});

	it('when a row of the old database was not read', async () => {
		// Without a status, the item is missing from what the import reads.
		await givenItem(1, { status_id: null });

		await expect(run()).rejects.toThrow('Expected 1 items, found 0.');
	});
});

it('refuses to run twice', async () => {
	await run();

	await expect(run()).rejects.toThrow('The new catalogue is not empty.');
	expect(await target.$count(products)).toBe(1);
});
