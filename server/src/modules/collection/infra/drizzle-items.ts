import { and, asc, desc, eq, type SQL, sql } from 'drizzle-orm';

import {
	type Database,
	type Transaction,
	violatedConstraint,
} from '../../../database/database';
import { BusinessError } from '../../../kernel/business-error';
import type { Files } from '../../../kernel/files';
import { toReference } from '../../catalog/infra/rows';
import { brands, products, sneakerDetails } from '../../catalog/infra/schema';
import type { Items } from '../domain/items';
import { collectionItems, itemPhotos, sneakerItemDetails } from './schema';

const isItem = (ownerId: string, itemId: string) =>
	and(eq(collectionItems.id, itemId), eq(collectionItems.ownerId, ownerId));

export function createDrizzleItems({
	database,
	files,
}: {
	database: Database | Transaction;
	files: Files;
}): Items {
	async function read(items: SQL | undefined, photosOfThem: SQL) {
		const rows = await database
			.select({
				item: collectionItems,
				details: sneakerItemDetails,
				product: products,
				brand: brands,
				sneaker: sneakerDetails,
			})
			.from(collectionItems)
			.innerJoin(
				sneakerItemDetails,
				eq(sneakerItemDetails.itemId, collectionItems.id)
			)
			.innerJoin(products, eq(products.id, collectionItems.productId))
			.innerJoin(brands, eq(brands.id, products.brandId))
			.innerJoin(
				sneakerDetails,
				eq(sneakerDetails.productId, products.id)
			)
			.where(items)
			.orderBy(desc(collectionItems.addedAt), asc(collectionItems.id));
		if (rows.length === 0) return [];

		const photos = await database
			.select()
			.from(itemPhotos)
			.where(photosOfThem)
			.orderBy(asc(itemPhotos.position));
		const photosByItem = Map.groupBy(photos, (photo) => photo.itemId);

		return rows.map(({ item, details, ...reference }) => ({
			id: item.id,
			ownerId: item.ownerId,
			addedAt: item.addedAt.toISOString(),
			// The database refuses a sneaker without them.
			condition: item.condition!,
			status: item.status!,
			photos: (photosByItem.get(item.id) ?? []).map(({ id, path }) => ({
				id,
				url: files.urlOf(path),
			})),
			pricePaid: item.pricePaid,
			estimatedValue: item.estimatedValue,
			note: item.note,
			details: {
				reference: {
					...toReference(reference, files),
					model: item.modelName ?? reference.product.model,
				},
				size: { EU: details.sizeEu, US: details.sizeUs },
				hasOriginalBox: details.hasOriginalBox,
				isDeadstock: details.isDeadstock,
			},
		}));
	}

	return {
		list: (ownerId) =>
			read(
				eq(collectionItems.ownerId, ownerId),
				eq(itemPhotos.ownerId, ownerId)
			),

		async find(ownerId, itemId) {
			const [item] = await read(
				isItem(ownerId, itemId),
				eq(itemPhotos.itemId, itemId)
			);
			return item ?? null;
		},

		async claim(ownerId, itemId) {
			const [mine] = await database
				.select({ id: collectionItems.id })
				.from(collectionItems)
				.innerJoin(
					sneakerItemDetails,
					eq(sneakerItemDetails.itemId, collectionItems.id)
				)
				.where(isItem(ownerId, itemId))
				.for('update');
			if (!mine) throw new BusinessError('not_found', 'No such item.');
		},

		async save(ownerId, itemId, { details, ...columns }) {
			const { size, referenceId, modelName, ...sneaker } = details;
			const values = {
				...columns,
				productId: referenceId,
				// The app sends the one it shows: only a correction is kept.
				modelName: modelName
					? sql`nullif(${modelName}, (select ${products.model} from ${products} where ${products.id} = ${referenceId}))`
					: null,
			};
			const sneakerValues = {
				...sneaker,
				sizeEu: size.EU,
				sizeUs: size.US,
			};
			try {
				await database.transaction(async (transaction) => {
					await transaction
						.insert(collectionItems)
						.values({ id: itemId, ownerId, ...values })
						.onConflictDoUpdate({
							target: collectionItems.id,
							set: values,
						});
					await transaction
						.insert(sneakerItemDetails)
						.values({ itemId, ...sneakerValues })
						.onConflictDoUpdate({
							target: sneakerItemDetails.itemId,
							set: sneakerValues,
						});
				});
			} catch (error) {
				if (
					violatedConstraint(error) ===
					'collection_items_product_id_products_id_fk'
				) {
					throw new BusinessError('invalid', 'Unknown reference.');
				}
				throw error;
			}
		},

		remove: (ownerId, itemId) =>
			database.transaction(async (transaction) => {
				// First: a save in progress may still give it a photo.
				const [mine] = await transaction
					.select({ id: collectionItems.id })
					.from(collectionItems)
					.where(isItem(ownerId, itemId))
					.for('update');
				if (!mine) return [];

				// The rows of the photos go with the item, so they are read before.
				const photos = await transaction
					.select({ path: itemPhotos.path })
					.from(itemPhotos)
					.where(
						and(
							eq(itemPhotos.itemId, itemId),
							eq(itemPhotos.ownerId, ownerId)
						)
					);
				await transaction
					.delete(collectionItems)
					.where(isItem(ownerId, itemId));
				return photos.map(({ path }) => path);
			}),
	};
}
