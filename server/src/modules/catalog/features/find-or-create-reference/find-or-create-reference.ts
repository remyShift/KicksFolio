import { isSameModel } from '@/modules/catalog/domain/reference';

import { OTHER_BRAND_ID, type References } from '../../domain/references';

/** What someone says of a sneaker. */
export type DescribedReference = {
	brand: { id: number } | null;
	model: string;
	sku: string | null;
	gender: 'men' | 'women';
	description: string | null;
};

/**
 * Gives the id of the reference with this SKU, or else of the same model of the brand.
 * Creates it when there is none, without the SKU: nothing proves that it is the right one.
 *
 * To call in a transaction, so that two people adding the same new model share it.
 */
export async function findOrCreateReference(
	references: References,
	accountId: string,
	{ brand, model, sku, gender, description }: DescribedReference
): Promise<string> {
	const known = sku && (await references.bySku(sku));
	if (known) return known.id;

	const brandId = brand?.id ?? OTHER_BRAND_ID;
	const models = await references.claimModels(brandId, gender);
	const match = models.find((other) => isSameModel(other.model, model));
	if (match) return match.id;

	return references.describe(
		{ brandId, model, gender, description: description || null },
		accountId
	);
}
