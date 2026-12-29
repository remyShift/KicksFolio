import type {
	FoundReference,
	ReferenceSearch,
} from '../domain/reference-search';

/** `barcodes` gives the SKU behind each barcode. */
export function createMemorySearch(
	references: FoundReference[],
	barcodes: Record<string, string> = {}
): ReferenceSearch {
	const bySku = async (sku: string) =>
		references.find((reference) => reference.sku === sku) ?? null;

	return {
		bySku,
		byBarcode: async (barcode) =>
			barcodes[barcode] ? bySku(barcodes[barcode]) : null,
		isPaused: async () => false,
	};
}
