import { eq } from 'drizzle-orm';

import { type Database, violatedConstraint } from '../../../database/database';
import type { Files } from '../../../files/files';
import type { References } from '../domain/references';
import { toReference } from './rows';
import { brands, products, sneakerDetails } from './schema';

export function createDrizzleReferences({
	database,
	files,
}: {
	database: Database;
	files: Files;
}): References {
	return {
		async bySku(sku) {
			const [row] = await database
				.select({
					product: products,
					brand: brands,
					sneaker: sneakerDetails,
				})
				.from(sneakerDetails)
				.innerJoin(products, eq(products.id, sneakerDetails.productId))
				.innerJoin(brands, eq(brands.id, products.brandId))
				.where(eq(sneakerDetails.sku, sku));
			return row ? toReference(row, files) : null;
		},

		async add({ sku, gender, ...product }) {
			try {
				await database.transaction(async (transaction) => {
					const [added] = await transaction
						.insert(products)
						.values(product)
						.returning({ id: products.id });
					await transaction
						.insert(sneakerDetails)
						.values({ productId: added!.id, sku, gender });
				});
			} catch (error) {
				// From another search, or found by its barcode.
				if (
					violatedConstraint(error) !== 'sneaker_details_sku_unique'
				) {
					throw error;
				}
			}
		},
	};
}
