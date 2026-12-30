import { eq } from 'drizzle-orm';
import { beforeAll, describe, expect, it } from 'vitest';

import { BRANDS } from '@/modules/catalog/domain/brand';

import { OTHER_BRAND_ID } from '../modules/catalog';
import type { Database } from './database';
import {
	brands,
	clothingItemDetails,
	collectionItems,
	itemPhotos,
	products,
	sneakerDetails,
	sneakerItemDetails,
	users,
	wishlistItems,
} from './schema';
import { createTestDatabase } from './test-database';

let database: Database;

beforeAll(async () => {
	database = await createTestDatabase();
});

let count = 0;

async function givenAccount() {
	count += 1;
	const [user] = await database
		.insert(users)
		.values({ name: 'Ada', email: `ada${count}@example.com` })
		.returning();
	return user!.id;
}

async function givenProduct(createdBy: string | null = null) {
	const [product] = await database
		.insert(products)
		.values({ brandId: 1, model: 'Air Max 90', createdBy })
		.returning();
	return product!.id;
}

async function givenItem(ownerId: string, productId: string) {
	const [item] = await database
		.insert(collectionItems)
		.values({ ownerId, productId, condition: 9, status: 'rocking' })
		.returning();
	return item!.id;
}

/** The name of the constraint that refused the query. */
async function refusalOf(query: PromiseLike<unknown>) {
	try {
		await query;
	} catch (error) {
		return (error as { cause: { constraint: string } }).cause.constraint;
	}
	return null;
}

it('has every brand the app offers, and the one for all the others', async () => {
	const rows = await database.select().from(brands);

	expect(rows).toEqual(
		expect.arrayContaining([
			...BRANDS,
			{ id: OTHER_BRAND_ID, name: 'Other' },
		])
	);
});

describe('the schema', () => {
	it('deletes what an account owns, and keeps the products it created', async () => {
		const ownerId = await givenAccount();
		const productId = await givenProduct(ownerId);
		const itemId = await givenItem(ownerId, productId);
		await database
			.insert(itemPhotos)
			.values({ ownerId, itemId, path: 'a.jpg', position: 0 });
		await database.insert(wishlistItems).values({ ownerId, productId });

		await database.delete(users).where(eq(users.id, ownerId));

		expect(await database.$count(collectionItems)).toBe(0);
		expect(await database.$count(itemPhotos)).toBe(0);
		expect(await database.$count(wishlistItems)).toBe(0);
		const [product] = await database
			.select()
			.from(products)
			.where(eq(products.id, productId));
		expect(product).toMatchObject({ createdBy: null });
	});

	it('lets someone own the same product twice', async () => {
		const ownerId = await givenAccount();
		const productId = await givenProduct();
		await givenItem(ownerId, productId);

		expect(await refusalOf(givenItem(ownerId, productId))).toBeNull();
	});

	it('refuses to wish for the same product twice', async () => {
		const wish = {
			ownerId: await givenAccount(),
			productId: await givenProduct(),
		};
		await database.insert(wishlistItems).values(wish);

		expect(
			await refusalOf(database.insert(wishlistItems).values(wish))
		).toBe('wishlist_items_owner_id_product_id_pk');
	});

	it('refuses a second picture on a product', async () => {
		const product = {
			brandId: 1,
			model: 'Dunk Low',
			imagePath: 'dunk.jpg',
			imageUrl: 'https://example.com/dunk.jpg',
		};

		expect(await refusalOf(database.insert(products).values(product))).toBe(
			'products_single_image'
		);
	});

	it.each(['dz5485-612', ' DZ5485-612', ''])(
		'refuses the SKU "%s", not normalized',
		async (sku) => {
			const productId = await givenProduct();

			expect(
				await refusalOf(
					database
						.insert(sneakerDetails)
						.values({ productId, sku, gender: 'men' })
				)
			).toBe('sneaker_details_sku_normalized');
		}
	);

	it('accepts several products without a SKU', async () => {
		const [one, other] = [await givenProduct(), await givenProduct()];

		expect(
			await refusalOf(
				database.insert(sneakerDetails).values([
					{ productId: one, gender: 'men' },
					{ productId: other, gender: 'women' },
				])
			)
		).toBeNull();
	});

	it.each([
		{ condition: 0 },
		{ condition: 11 },
		{ condition: null },
		{ status: null },
		{ pricePaid: -1 },
		{ estimatedValue: -1 },
	])('refuses an item with %o', async (values) => {
		const item = {
			ownerId: await givenAccount(),
			productId: await givenProduct(),
			condition: 9,
			status: 'rocking' as const,
			...values,
		};

		expect(
			await refusalOf(database.insert(collectionItems).values(item))
		).toMatch(/^collection_items_/);
	});

	it.each([
		{ brandId: 1, unverifiedBrand: 'Mamie Tricote' },
		{ brandId: 1, isUnbranded: true },
		{ unverifiedBrand: 'Mamie Tricote', isUnbranded: true },
	])('refuses a garment with %o', async (brand) => {
		const [garment] = await database
			.insert(collectionItems)
			.values({ ownerId: await givenAccount() })
			.returning();

		expect(
			await refusalOf(
				database.insert(clothingItemDetails).values({
					itemId: garment!.id,
					type: 'top',
					color: 'white',
					hasTags: false,
					...brand,
				})
			)
		).toBe('clothing_item_details_one_brand');
	});

	it.each([
		{ sizeEu: 34.5 },
		{ sizeEu: 50.5 },
		{ sizeUs: 2.5 },
		{ sizeUs: 17.5 },
	])('refuses a sneaker with %o', async (size) => {
		const itemId = await givenItem(
			await givenAccount(),
			await givenProduct()
		);

		expect(
			await refusalOf(
				database.insert(sneakerItemDetails).values({
					itemId,
					sizeEu: 42,
					sizeUs: 8.5,
					hasOriginalBox: true,
					isDeadstock: false,
					...size,
				})
			)
		).toBe('sneaker_item_details_size_range');
	});
});
