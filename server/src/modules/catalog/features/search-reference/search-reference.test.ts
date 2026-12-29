import { RUNNER } from '@/modules/catalog/domain/reference-search.fixtures';

import type { SneakerSource } from '../../domain/sneaker-source';
import { createMemoryReferences } from '../../infra/memory-references';
import { searchReference } from './search-reference';

const BARCODE = '0123456789012';
const ANOTHER_SIZE = '0123456789029';
const SOURCED = { ...RUNNER, barcodes: [ANOTHER_SIZE] };

function setUp() {
	const source = {
		bySku: vi.fn<SneakerSource['bySku']>(async (sku) =>
			sku === RUNNER.sku ? SOURCED : null
		),
		byBarcode: vi.fn<SneakerSource['byBarcode']>(async () => SOURCED),
		byName: vi.fn<SneakerSource['byName']>(),
	};
	const maySearch = vi.fn(async (_accountId: string) => true);
	const references = createMemoryReferences();
	const search = searchReference({ references, source, maySearch });
	return { source, maySearch, references, search };
}

describe('searching a reference', () => {
	it('asks the source once, then answers from the catalogue', async () => {
		const { search, source } = setUp();

		expect(await search('ada', { sku: RUNNER.sku! })).toEqual(RUNNER);
		// The catalogue does not keep prices.
		expect(await search('ada', { sku: RUNNER.sku! })).toEqual({
			...RUNNER,
			estimatedValue: null,
		});

		expect(source.bySku).toHaveBeenCalledTimes(1);
	});

	it('keeps what a barcode finds', async () => {
		const { search, references } = setUp();

		expect(await search('ada', { barcode: BARCODE })).toEqual(RUNNER);

		expect(await references.bySku(RUNNER.sku!)).toMatchObject({
			model: RUNNER.model,
		});
	});

	it.each([
		['the barcode scanned', BARCODE],
		['the barcode of another size', ANOTHER_SIZE],
	])('asks nothing for %s once the model is found', async (_, barcode) => {
		const { search, source, maySearch } = setUp();
		await search('ada', { barcode: BARCODE });
		maySearch.mockResolvedValue(false);

		expect(await search('bob', { barcode })).toEqual({
			...RUNNER,
			estimatedValue: null,
		});

		expect(source.byBarcode).toHaveBeenCalledTimes(1);
	});

	it('knows the barcodes of a model found by its SKU', async () => {
		const { search, source } = setUp();
		await search('ada', { sku: RUNNER.sku! });

		expect(await search('ada', { barcode: ANOTHER_SIZE })).not.toBeNull();

		expect(source.byBarcode).not.toHaveBeenCalled();
	});

	it('learns the barcodes of a model that was already in the catalogue', async () => {
		const { search, source, references } = setUp();
		await references.add({
			...RUNNER,
			brandId: 1,
			sku: RUNNER.sku!,
			gender: 'men',
		});

		await search('ada', { barcode: BARCODE });
		await search('ada', { barcode: BARCODE });

		expect(source.byBarcode).toHaveBeenCalledTimes(1);
	});

	it('gives null when nobody knows it', async () => {
		const { search } = setUp();

		expect(await search('ada', { sku: 'NOPE-000' })).toBeNull();
	});

	it('refuses an account that searched too much, except what is in the catalogue', async () => {
		const { search, maySearch, source } = setUp();
		await search('ada', { sku: RUNNER.sku! });
		source.bySku.mockClear();
		maySearch.mockImplementation(async (accountId) => accountId !== 'ada');

		await expect(search('ada', { sku: 'NOPE-000' })).rejects.toMatchObject({
			reason: 'limit_reached',
		});
		expect(source.bySku).not.toHaveBeenCalled();
		expect(await search('ada', { sku: RUNNER.sku! })).not.toBeNull();
		expect(await search('bob', { sku: 'NOPE-000' })).toBeNull();
	});
});
