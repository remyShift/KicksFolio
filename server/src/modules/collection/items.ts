import { and, asc, desc, eq } from 'drizzle-orm';
import { z } from 'zod';

import { type Item, ITEM_STATUSES } from '@/modules/collection/domain/item';

import {
	type Database,
	type Transaction,
	violatedConstraint,
} from '../../database/database';
import { type Files, forgetFiles } from '../../files/files';
import { BusinessError } from '../../kernel/business-error';
import { DEFAULT_GENDER, findOrCreateReference, MAX_LENGTH } from '../catalog';
import { createDrizzleReferences } from '../catalog/infra/drizzle-references';
import { toReference } from '../catalog/infra/rows';
import { brands, products, sneakerDetails } from '../catalog/infra/schema';
import {
	collectionItems,
	itemPhotos,
	sneakerItemDetails,
} from './infra/schema';
import { setPhotos } from './photos';

const amount = z.number().min(0).max(99_999_999).nullable();

/** What someone says of a sneaker. Its picture is not read: the catalogue is shared by everyone. */
const describedReference = z.object({
	brand: z.object({ id: z.int() }).nullable(),
	model: z.string().trim().min(1).max(MAX_LENGTH.model),
	sku: z.string().trim().toUpperCase().max(MAX_LENGTH.sku).nullable(),
	gender: z
		.enum(['men', 'women'])
		.nullable()
		.transform((gender) => gender ?? DEFAULT_GENDER),
	description: z.string().trim().max(MAX_LENGTH.description).nullable(),
});

export const itemSchema = z.object({
	condition: z.int().min(1).max(10),
	status: z.enum(ITEM_STATUSES),
	pricePaid: amount,
	estimatedValue: amount,
	/** The ids of photos already sent, in order. */
	photos: z
		.array(z.uuid())
		.max(10)
		.refine((ids) => new Set(ids).size === ids.length),
	details: z.object({
		size: z.object({
			EU: z.number().min(35).max(50).multipleOf(0.5),
			US: z.number().min(3).max(17).multipleOf(0.5),
		}),
		hasOriginalBox: z.boolean(),
		isDeadstock: z.boolean(),
		/** One of the catalogue, or a description to find or create it. */
		reference: z.union([z.object({ id: z.uuid() }), describedReference]),
	}),
});

type SentItem = z.output<typeof itemSchema>;
type Dependencies = { database: Database; files: Files };

/** Most recent first. With `itemId`, only this one. */
export async function readItems(
	database: Database | Transaction,
	files: Files,
	{ ownerId, itemId }: { ownerId: string; itemId?: string }
): Promise<Item[]> {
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
		.innerJoin(sneakerDetails, eq(sneakerDetails.productId, products.id))
		.where(
			and(
				eq(collectionItems.ownerId, ownerId),
				itemId ? eq(collectionItems.id, itemId) : undefined
			)
		)
		.orderBy(desc(collectionItems.addedAt), asc(collectionItems.id));
	if (rows.length === 0) return [];

	const photos = await database
		.select()
		.from(itemPhotos)
		.where(
			itemId
				? eq(itemPhotos.itemId, itemId)
				: eq(itemPhotos.ownerId, ownerId)
		)
		.orderBy(asc(itemPhotos.position));
	const photosByItem = Map.groupBy(photos, (photo) => photo.itemId);

	return rows.map(({ item, details, ...reference }) => ({
		id: item.id,
		ownerId: item.ownerId,
		addedAt: item.addedAt.toISOString(),
		condition: item.condition,
		status: item.status,
		photos: (photosByItem.get(item.id) ?? []).map(({ id, path }) => ({
			id,
			url: files.urlOf(path),
		})),
		pricePaid: item.pricePaid,
		estimatedValue: item.estimatedValue,
		details: {
			reference: toReference(reference, files),
			size: { EU: details.sizeEu, US: details.sizeUs },
			hasOriginalBox: details.hasOriginalBox,
			isDeadstock: details.isDeadstock,
		},
	}));
}

/** What others see of an item. Names each field: a new one stays private until it is added here. */
export function toPublicItem(item: Item) {
	const { id, condition, status, photos, estimatedValue, details } = item;
	return { id, condition, status, photos, estimatedValue, details };
}

/** Adds the item, or changes the one that has this id. Everything is saved, or nothing. */
export async function writeItem(
	{ database, files }: Dependencies,
	{ ownerId, itemId }: { ownerId: string; itemId?: string },
	sent: SentItem
): Promise<Item> {
	const { photos, details, ...columns } = sent;
	const { size, reference, ...sneaker } = details;
	const sneakerColumns = { ...sneaker, sizeEu: size.EU, sizeUs: size.US };

	try {
		const { item, lost } = await database.transaction(
			async (transaction) => {
				// Before anything else, so that nothing is done for an item of someone else.
				if (itemId) await lockItem(transaction, { ownerId, itemId });

				const productId =
					'id' in reference
						? reference.id
						: await findOrCreateReference(
								createDrizzleReferences({
									database: transaction,
									files,
								}),
								ownerId,
								reference
							);

				const id = itemId ?? crypto.randomUUID();
				const values = { ...columns, productId };
				await transaction
					.insert(collectionItems)
					.values({ id, ownerId, ...values })
					.onConflictDoUpdate({
						target: collectionItems.id,
						set: values,
					});
				await transaction
					.insert(sneakerItemDetails)
					.values({ itemId: id, ...sneakerColumns })
					.onConflictDoUpdate({
						target: sneakerItemDetails.itemId,
						set: sneakerColumns,
					});
				const lostPhotos = await setPhotos(
					transaction,
					{ accountId: ownerId, itemId: id },
					photos
				);

				const [written] = await readItems(transaction, files, {
					ownerId,
					itemId: id,
				});
				return { item: written!, lost: lostPhotos };
			}
		);
		await forgetFiles(
			files,
			lost.map(({ path }) => path)
		);
		return item;
	} catch (error) {
		const constraint = violatedConstraint(error);
		if (constraint === 'products_brand_id_brands_id_fk') {
			throw new BusinessError('invalid', 'Unknown brand.');
		}
		if (constraint === 'collection_items_product_id_products_id_fk') {
			throw new BusinessError('invalid', 'Unknown reference.');
		}
		throw error;
	}
}

async function lockItem(
	transaction: Transaction,
	{ ownerId, itemId }: { ownerId: string; itemId: string }
) {
	const [mine] = await transaction
		.select({ id: collectionItems.id })
		.from(collectionItems)
		.where(
			and(
				eq(collectionItems.id, itemId),
				eq(collectionItems.ownerId, ownerId)
			)
		)
		.for('update');
	if (!mine) throw new BusinessError('not_found', 'No such item.');
}

/** Fine when it is already gone. */
export async function removeItem(
	{ database, files }: Dependencies,
	{ ownerId, itemId }: { ownerId: string; itemId: string }
) {
	const photos = await database.transaction(async (transaction) => {
		// The rows of the photos go with the item, so they are read before.
		const rows = await transaction
			.select({ path: itemPhotos.path })
			.from(itemPhotos)
			.where(
				and(
					eq(itemPhotos.itemId, itemId),
					eq(itemPhotos.ownerId, ownerId)
				)
			);
		const removed = await transaction
			.delete(collectionItems)
			.where(
				and(
					eq(collectionItems.id, itemId),
					eq(collectionItems.ownerId, ownerId)
				)
			)
			.returning({ id: collectionItems.id });
		return removed.length > 0 ? rows : [];
	});
	await forgetFiles(
		files,
		photos.map(({ path }) => path)
	);
}
