import type { Item } from '@/modules/collection/domain/item';

import type { Database } from './database/database';
import { products, sneakerDetails } from './modules/catalog/infra/schema';
import {
	collectionItems,
	itemPhotos,
	sneakerItemDetails,
} from './modules/collection/schema';

/** Its reference comes with it. `filesUrl` is where its photos are. */
export async function insertItem(
	database: Database,
	{ ownerId, ...item }: Item,
	filesUrl: string
) {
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
		const path = url.replace(`${filesUrl}/`, '');
		await database
			.insert(itemPhotos)
			.values({ id, ownerId, itemId: item.id, path, position });
	}
}
