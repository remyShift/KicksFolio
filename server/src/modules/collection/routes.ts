import { and, desc, eq } from 'drizzle-orm';
import { z } from 'zod';

import { type Database, violatedConstraint } from '../../database/database';
import { HttpError } from '../../http/errors';
import type { Route } from '../../http/route';
import { parse } from '../../http/validation';
import { toReference } from '../catalog/reference';
import { brands, products, sneakerDetails } from '../catalog/schema';
import { wishlistItems } from './schema';

const wishAddress = z.object({ referenceId: z.uuid() });

export function collectionRoutes(
	database: Database,
	filesUrl: string
): Route[] {
	return [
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
						reference: toReference(row, filesUrl),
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
						throw new HttpError('not_found', 'No such reference.');
					}
					throw error;
				}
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
