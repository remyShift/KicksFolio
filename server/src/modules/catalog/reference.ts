import type { InferSelectModel } from 'drizzle-orm';

import type { Files } from '../../files/files';
import type { brands, products, sneakerDetails } from './schema';

/** For every brand the app does not know. */
export const OTHER_BRAND_ID = 10;

type Row = {
	product: InferSelectModel<typeof products>;
	brand: InferSelectModel<typeof brands>;
	sneaker: InferSelectModel<typeof sneakerDetails>;
};

/** A sneaker model, as the app reads it. */
export function toReference({ product, brand, sneaker }: Row, files: Files) {
	return {
		id: product.id,
		brand: { id: brand.id, name: brand.name },
		model: product.model,
		sku: sneaker.sku,
		gender: sneaker.gender,
		description: product.description,
		imageUrl: product.imagePath
			? files.urlOf(product.imagePath)
			: product.imageUrl,
	};
}
