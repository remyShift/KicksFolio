import type { InferSelectModel } from 'drizzle-orm';

import type { brands, products, sneakerDetails } from './schema';

type Row = {
	product: InferSelectModel<typeof products>;
	brand: InferSelectModel<typeof brands>;
	sneaker: InferSelectModel<typeof sneakerDetails>;
};

/** A sneaker model, as the app reads it. `filesUrl` is where our pictures are served. */
export function toReference(
	{ product, brand, sneaker }: Row,
	filesUrl: string
) {
	return {
		id: product.id,
		brand: { id: brand.id, name: brand.name },
		model: product.model,
		sku: sneaker.sku,
		gender: sneaker.gender,
		description: product.description,
		imageUrl: product.imagePath
			? `${filesUrl}/${encodeURI(product.imagePath)}`
			: product.imageUrl,
	};
}
