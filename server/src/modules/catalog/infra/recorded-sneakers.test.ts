import { searchReference } from '../features/search-reference/search-reference';
import { createMemoryReferences } from './memory-references';
import { RECORDED_SNEAKERS } from './recorded-sneakers';
import { createRecordedSource } from './recorded-source';

const boxes = RECORDED_SNEAKERS.flatMap(({ model, sku, barcodes }) =>
	barcodes.map((barcode) => ({ model, sku, barcode }))
);

it.each(boxes)(
	'adds $model to the catalogue when $barcode is scanned',
	async ({ model, sku, barcode }) => {
		const references = createMemoryReferences();
		const search = searchReference({
			references,
			source: createRecordedSource(RECORDED_SNEAKERS),
			maySearch: async () => true,
		});

		await search('ada', { barcode });

		expect(await references.byBarcode(barcode)).toMatchObject({
			model,
			sku,
		});
	}
);
