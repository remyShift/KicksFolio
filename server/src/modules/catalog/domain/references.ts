import type { Reference } from '@/modules/catalog/domain/reference';
import type { FoundReference } from '@/modules/catalog/domain/reference-search';

/** For every brand the app does not know. */
export const OTHER_BRAND_ID = 10;

/** For unisex and children's models: in the catalogue, a reference is for men or for women. */
export const DEFAULT_GENDER = 'men';

/** What a search gives must fit too, since the app sends it back with the item. */
export const MAX_LENGTH = { model: 100, sku: 50, description: 5000 };

/** A reference that a search found, ready to join the catalogue. */
export type NewReference = {
	brandId: number;
	model: string;
	sku: string;
	gender: 'men' | 'women';
	description: string | null;
	imageUrl: string | null;
};

/** The catalogue, shared by everyone. */
export type References = {
	bySku(sku: string): Promise<Reference | null>;
	/** Does nothing when a reference already has this SKU. */
	add(reference: NewReference): Promise<void>;
};

/** Null without a SKU or a model: nobody could find it again. */
export function toNewReference({
	brand,
	model,
	sku,
	gender,
	description,
	imageUrl,
}: FoundReference): NewReference | null {
	if (!sku || !model) return null;
	return {
		brandId: brand?.id ?? OTHER_BRAND_ID,
		model,
		sku,
		gender: gender ?? DEFAULT_GENDER,
		description,
		imageUrl,
	};
}
