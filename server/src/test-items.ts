import { randomUUID } from 'node:crypto';

import type { Reference } from '@/modules/catalog/domain/reference';
import type { Item } from '@/modules/collection/domain/item';

import type { Database } from './database/database';
import { profiles, users } from './modules/account/infra/schema';
import { products, sneakerDetails } from './modules/catalog/infra/schema';
import {
	collectionItems,
	itemPhotos,
	sneakerItemDetails,
} from './modules/collection/infra/schema';

export async function insertAccount(database: Database) {
	const id = randomUUID();
	await database
		.insert(users)
		.values({ id, name: '', email: `${id}@example.com` });
	return id;
}

/** An account that chose its username. */
export async function insertProfile(database: Database, username: string) {
	const userId = await insertAccount(database);
	await database.insert(profiles).values({
		userId,
		username,
		size: 42,
		sizeUnit: 'EU',
		isInstagramVisible: false,
	});
	return userId;
}

export async function insertReference(
	database: Database,
	{ brand, gender, sku, ...product }: Reference
) {
	if (!brand || !gender) throw new Error('Required by the database');
	await database.insert(products).values({ ...product, brandId: brand.id });
	await database
		.insert(sneakerDetails)
		.values({ productId: product.id, sku, gender });
}

/** Its reference comes with it. `filesUrl` is where its photos are. */
export async function insertItem(
	database: Database,
	{ ownerId, ...item }: Item,
	filesUrl: string
) {
	const { reference, size, ...sneaker } = item.details;
	await insertReference(database, reference);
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
		const path = url.replace(`${filesUrl}/`, '');
		await database
			.insert(itemPhotos)
			.values({ id, ownerId, itemId: item.id, path, position });
	}
}
