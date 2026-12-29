import type { InferSelectModel } from 'drizzle-orm';

import type { Reference } from '@/modules/catalog/domain/reference';

import type { Files } from '../../../kernel/files';
import type { brands, products, sneakerDetails } from './schema';

type Row = {
	product: InferSelectModel<typeof products>;
	brand: InferSelectModel<typeof brands>;
	sneaker: InferSelectModel<typeof sneakerDetails>;
};

/** A sneaker model, as the app reads it. */
export function toReference(
	{ product, brand, sneaker }: Row,
	files: Files
): Reference {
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
