import type { Reference } from '@/modules/catalog/domain/reference';
import type { FoundReference } from '@/modules/catalog/domain/reference-search';

import type { Price } from './price';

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
	/** Of any size. */
	byBarcode(barcode: string): Promise<Reference | null>;
	/** Does nothing when a reference already has this SKU. */
	add(reference: NewReference): Promise<void>;
	/** For the reference with this SKU. A barcode stays with the first one that had it. */
	keepBarcodes(sku: string, barcodes: string[]): Promise<void>;
	/** Null when it was never asked. */
	priceOf(sku: string): Promise<Price | null>;
	/** Without a value, the last one known stays. */
	keepPrice(sku: string, price: Price): Promise<void>;
	/** Someone saw a price that is too old. The first time counts, until the next price. */
	wantPrice(sku: string): Promise<void>;
	/** At most `count` of those, wanted for the longest first. */
	wantedPrices(count: number): Promise<{ sku: string; since: Date }[]>;
	/** The SKUs of those. Nobody else gets them, unless someone wants them again. */
	takeWantedPrices(count: number): Promise<string[]>;
	/**
	 * The oldest first. Until the end of the transaction, nobody else can claim them, nor
	 * so add one.
	 */
	claimModels(
		brandId: number,
		gender: NewReference['gender']
	): Promise<{ id: string; model: string }[]>;
	/** Adds a reference as someone described it, and gives its id. Refuses an unknown brand. */
	describe(
		reference: Omit<NewReference, 'sku' | 'imageUrl'>,
		createdBy: string | null
	): Promise<string>;
	/** Null when it has a picture, or when someone already searched for one. */
	claimPictureSearch(referenceId: string): Promise<Reference | null>;
	/** The search did not finish: it can be claimed again. */
	releasePictureSearch(referenceId: string): Promise<void>;
	complete(
		referenceId: string,
		missing: Pick<Reference, 'imageUrl' | 'description' | 'sku'>
	): Promise<void>;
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
