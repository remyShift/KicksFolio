import type { Reference } from './reference';

/** What a search knows of a sneaker, before anyone adds it to a collection. */
export type FoundReference = Omit<Reference, 'id'> & {
	/** Average price on the resale market. */
	estimatedValue: number | null;
};

/** Nobody can search for now, however many times they try: the sneaker is described by hand. */
export class SearchUnavailable extends Error {
	constructor() {
		super('There is no search for now.');
		this.name = 'SearchUnavailable';
	}
}

/** Both give null when nothing matches, and may throw `SearchUnavailable`. */
export type ReferenceSearch = {
	bySku(sku: string): Promise<FoundReference | null>;
	byBarcode(barcode: string): Promise<FoundReference | null>;
	/** Whether it surely finds nothing new for now, such as without any credit left. */
	isPaused(): Promise<boolean>;
};

/** The way a SKU is written in the catalogue. */
export function normalizeSku(sku: string): string {
	return sku.trim().toUpperCase();
}

/** Whether it can be one, once normalized. Nothing else is searched. */
export function isSku(sku: string): boolean {
	return /^[A-Z0-9][A-Z0-9 ./-]{1,49}$/.test(sku);
}
