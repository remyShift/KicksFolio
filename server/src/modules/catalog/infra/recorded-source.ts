import { normalizeBarcode } from '../domain/barcode';
import type { SneakerSource, SourcedReference } from '../domain/sneaker-source';

/** For a server of test: searching costs nothing, and finds only these. */
export function createRecordedSource(
	sneakers: SourcedReference[]
): SneakerSource {
	return {
		// They never change.
		refreshPrice: async () => {},
		bySku: async (sku) =>
			sneakers.find((sneaker) => sneaker.sku === sku) ?? null,
		byBarcode: async (barcode) =>
			sneakers.find(({ barcodes }) =>
				barcodes
					.map(normalizeBarcode)
					.includes(normalizeBarcode(barcode))
			) ?? null,
		byName: async (name) =>
			sneakers.filter(({ brand, model }) =>
				`${brand?.name ?? ''} ${model}`
					.toLowerCase()
					.includes(name.toLowerCase())
			),
	};
}
