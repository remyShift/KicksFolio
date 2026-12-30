import { and, asc, desc, eq, type SQL } from 'drizzle-orm';

import type { GarmentBrand } from '@/modules/collection/domain/garment';

import type { Database, Transaction } from '../../../database/database';
import { BusinessError } from '../../../kernel/business-error';
import type { Files } from '../../../kernel/files';
import { brands } from '../../catalog/infra/schema';
import type { Clothes } from '../domain/clothes';
import { clothingItemDetails, collectionItems, itemPhotos } from './schema';

const isMine = (ownerId: string, garmentId: string) =>
	and(
		eq(collectionItems.id, garmentId),
		eq(collectionItems.ownerId, ownerId)
	);

export function createDrizzleClothes({
	database,
	files,
}: {
	database: Database | Transaction;
	files: Files;
}): Clothes {
	async function read(clothes: SQL | undefined, photosOfThem: SQL) {
		const rows = await database
			.select({
				item: collectionItems,
				details: clothingItemDetails,
				brand: brands.name,
			})
			.from(collectionItems)
			.innerJoin(
				clothingItemDetails,
				eq(clothingItemDetails.itemId, collectionItems.id)
			)
			.leftJoin(brands, eq(brands.id, clothingItemDetails.brandId))
			.where(clothes)
			.orderBy(desc(collectionItems.addedAt), asc(collectionItems.id));
		const photos = await database
			.select()
			.from(itemPhotos)
			.where(photosOfThem)
			.orderBy(asc(itemPhotos.position));
		const photosByItem = Map.groupBy(photos, ({ itemId }) => itemId);

		return rows.map(
			({
				item,
				brand,
				details: { itemId, brandId: _, unverifiedBrand, ...details },
			}) => ({
				id: itemId,
				addedAt: item.addedAt.toISOString(),
				...details,
				brand: toGarmentBrand(brand, unverifiedBrand),
				condition: item.condition,
				status: item.status,
				pricePaid: item.pricePaid,
				note: item.note,
				photos: (photosByItem.get(itemId) ?? []).map(
					({ id, path }) => ({
						id,
						url: files.urlOf(path),
					})
				),
			})
		);
	}

	return {
		list: (ownerId) =>
			read(
				eq(collectionItems.ownerId, ownerId),
				eq(itemPhotos.ownerId, ownerId)
			),

		async find(ownerId, garmentId) {
			const [garment] = await read(
				isMine(ownerId, garmentId),
				eq(itemPhotos.itemId, garmentId)
			);
			return garment ?? null;
		},

		async claim(ownerId, garmentId) {
			const [mine] = await database
				.select({ id: collectionItems.id })
				.from(collectionItems)
				.innerJoin(
					clothingItemDetails,
					eq(clothingItemDetails.itemId, collectionItems.id)
				)
				.where(isMine(ownerId, garmentId))
				.for('update');
			if (!mine) throw new BusinessError('not_found', 'No such garment.');
		},

		save: (ownerId, garmentId, garment) =>
			database.transaction(async (transaction) => {
				const { condition, status, pricePaid, note, ...details } =
					garment;
				const piece = { condition, status, pricePaid, note };
				await transaction
					.insert(collectionItems)
					.values({ id: garmentId, ownerId, ...piece })
					.onConflictDoUpdate({
						target: collectionItems.id,
						set: piece,
					});
				await transaction
					.insert(clothingItemDetails)
					.values({ itemId: garmentId, ...details })
					.onConflictDoUpdate({
						target: clothingItemDetails.itemId,
						set: details,
					});
			}),
	};
}

function toGarmentBrand(
	verified: string | null,
	unverified: string | null
): GarmentBrand | null {
	if (verified !== null) return { name: verified, isVerified: true };
	if (unverified !== null) return { name: unverified, isVerified: false };
	return null;
}
