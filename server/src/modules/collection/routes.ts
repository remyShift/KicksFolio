import { and, desc, eq } from 'drizzle-orm';
import { z } from 'zod';

import { type Database, violatedConstraint } from '../../database/database';
import type { Files } from '../../files/files';
import type { Route } from '../../http/route';
import { parse } from '../../http/validation';
import { BusinessError } from '../../kernel/business-error';
import { completeReference } from '../catalog/complete-reference';
import type { MaySearch } from '../catalog/domain/search-quota';
import type { SneakerSource } from '../catalog/domain/sneaker-source';
import { toReference } from '../catalog/infra/rows';
import { brands, products, sneakerDetails } from '../catalog/infra/schema';
import type { Notifier } from '../notifications/notifier';
import { itemSchema, readItems, removeItem, writeItem } from './items';
import { receivePhoto } from './photos';
import { wishlistItems } from './schema';

const wishAddress = z.object({ referenceId: z.uuid() });

const itemAddress = z.object({ itemId: z.uuid() });

export function collectionRoutes(dependencies: {
	database: Database;
	files: Files;
	source: SneakerSource;
	maySearch: MaySearch;
	notifier: Notifier;
}): Route[] {
	const { database, files, notifier } = dependencies;

	return [
		{
			method: 'get',
			path: '/items',
			access: 'account',
			handle: async (_req, res, account) => {
				res.json(
					await readItems(database, files, { ownerId: account.id })
				);
			},
		},
		{
			method: 'post',
			path: '/items',
			access: 'account',
			handle: async (req, res, account) => {
				const item = await writeItem(
					dependencies,
					{ ownerId: account.id },
					parse(itemSchema, req.body)
				);
				await notifier.itemAdded(account.id);
				res.status(201).json(item);
			},
		},
		{
			method: 'put',
			path: '/items/:itemId',
			access: 'account',
			handle: async (req, res, account) => {
				const { itemId } = parse(itemAddress, req.params);
				const item = await writeItem(
					dependencies,
					{ ownerId: account.id, itemId },
					parse(itemSchema, req.body)
				);
				res.json(item);
			},
		},
		{
			method: 'delete',
			path: '/items/:itemId',
			access: 'account',
			handle: async (req, res, account) => {
				const { itemId } = parse(itemAddress, req.params);
				await removeItem(dependencies, { ownerId: account.id, itemId });
				res.status(204).end();
			},
		},
		{
			// Before the item, which then names its photos.
			method: 'post',
			path: '/photos',
			access: 'account',
			limit: { calls: 200, seconds: 3600 },
			handle: async (req, res, account) => {
				res.status(201).json(
					await receivePhoto(dependencies, account.id, req, res)
				);
			},
		},
		{
			method: 'get',
			path: '/wishes',
			access: 'account',
			handle: async (_req, res, account) => {
				const rows = await database
					.select({
						product: products,
						brand: brands,
						sneaker: sneakerDetails,
						addedAt: wishlistItems.addedAt,
					})
					.from(wishlistItems)
					.innerJoin(
						products,
						eq(products.id, wishlistItems.productId)
					)
					.innerJoin(brands, eq(brands.id, products.brandId))
					.innerJoin(
						sneakerDetails,
						eq(sneakerDetails.productId, products.id)
					)
					.where(eq(wishlistItems.ownerId, account.id))
					.orderBy(desc(wishlistItems.addedAt));
				res.json(
					rows.map(({ addedAt, ...row }) => ({
						reference: toReference(row, files),
						addedAt,
					}))
				);
			},
		},
		{
			method: 'put',
			path: '/wishes/:referenceId',
			access: 'account',
			handle: async (req, res, account) => {
				const { referenceId } = parse(wishAddress, req.params);
				try {
					await database
						.insert(wishlistItems)
						.values({ ownerId: account.id, productId: referenceId })
						.onConflictDoNothing();
				} catch (error) {
					if (
						violatedConstraint(error) ===
						'wishlist_items_product_id_products_id_fk'
					) {
						throw new BusinessError(
							'not_found',
							'No such reference.'
						);
					}
					throw error;
				}
				await completeReference(dependencies, account.id, referenceId);
				res.status(204).end();
			},
		},
		{
			method: 'delete',
			path: '/wishes/:referenceId',
			access: 'account',
			handle: async (req, res, account) => {
				const { referenceId } = parse(wishAddress, req.params);
				await database
					.delete(wishlistItems)
					.where(
						and(
							eq(wishlistItems.ownerId, account.id),
							eq(wishlistItems.productId, referenceId)
						)
					);
				res.status(204).end();
			},
		},
	];
}
