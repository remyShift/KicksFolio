import { and, desc, eq } from 'drizzle-orm';

import { type Database, violatedConstraint } from '../../../database/database';
import { BusinessError } from '../../../kernel/business-error';
import type { Files } from '../../../kernel/files';
import { toReference } from '../../catalog/infra/rows';
import { brands, products, sneakerDetails } from '../../catalog/infra/schema';
import type { Wishes } from '../domain/wishes';
import { wishlistItems } from './schema';

export function createDrizzleWishes({
	database,
	files,
}: {
	database: Database;
	files: Files;
}): Wishes {
	return {
		async list(accountId) {
			const rows = await database
				.select({
					product: products,
					brand: brands,
					sneaker: sneakerDetails,
					addedAt: wishlistItems.addedAt,
				})
				.from(wishlistItems)
				.innerJoin(products, eq(products.id, wishlistItems.productId))
				.innerJoin(brands, eq(brands.id, products.brandId))
				.innerJoin(
					sneakerDetails,
					eq(sneakerDetails.productId, products.id)
				)
				.where(eq(wishlistItems.ownerId, accountId))
				.orderBy(desc(wishlistItems.addedAt));
			return rows.map(({ addedAt, ...row }) => ({
				reference: toReference(row, files),
				addedAt: addedAt.toISOString(),
			}));
		},

		async add(accountId, referenceId) {
			try {
				await database
					.insert(wishlistItems)
					.values({ ownerId: accountId, productId: referenceId })
					.onConflictDoNothing();
			} catch (error) {
				if (
					violatedConstraint(error) ===
					'wishlist_items_product_id_products_id_fk'
				) {
					throw new BusinessError('not_found', 'No such reference.');
				}
				throw error;
			}
		},

		async remove(accountId, referenceId) {
			await database
				.delete(wishlistItems)
				.where(
					and(
						eq(wishlistItems.ownerId, accountId),
						eq(wishlistItems.productId, referenceId)
					)
				);
		},
	};
}
