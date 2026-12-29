import { RUNNER } from '@/modules/catalog/domain/reference-search.fixtures';

import { BusinessError } from '../../../../kernel/business-error';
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
		isPaused: async () => false,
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
		expect(await search('ada', { sku: RUNNER.sku! })).toEqual(RUNNER);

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

		expect(await search('bob', { barcode })).toEqual(RUNNER);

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

describe('the price of a model of the catalogue', () => {
	const sku = RUNNER.sku!;
	const DAY = 86_400_000;

	beforeEach(() => vi.useFakeTimers({ toFake: ['Date'] }));
	afterEach(() => vi.useRealTimers());

	/** In the catalogue since before we kept the prices. */
	async function withoutPrice() {
		const context = setUp();
		await context.references.add({
			...RUNNER,
			model: 'Our own name',
			brandId: 1,
			sku,
			gender: 'men',
		});
		return context;
	}

	it('is asked when we never had it, then kept with the barcodes', async () => {
		const { search, source } = await withoutPrice();
		const expected = { ...RUNNER, model: 'Our own name' };

		expect(await search('ada', { sku })).toEqual(expected);
		expect(await search('ada', { sku })).toEqual(expected);
		expect(await search('ada', { barcode: ANOTHER_SIZE })).toEqual(
			expected
		);

		expect(source.bySku).toHaveBeenCalledTimes(1);
		expect(source.byBarcode).not.toHaveBeenCalled();
	});

	it('is asked again after 30 days', async () => {
		const { search, source } = setUp();
		await search('ada', { sku });
		source.bySku.mockResolvedValue({ ...SOURCED, estimatedValue: 150 });

		vi.setSystemTime(Date.now() + 29 * DAY);
		expect(await search('ada', { sku })).toMatchObject({
			estimatedValue: 120,
		});
		vi.setSystemTime(Date.now() + 2 * DAY);
		expect(await search('ada', { barcode: ANOTHER_SIZE })).toMatchObject({
			estimatedValue: 150,
		});

		expect(source.bySku).toHaveBeenCalledTimes(2);
	});

	it.each([
		['the source gives none', { ...SOURCED, estimatedValue: null }],
		['the source lost the model', null],
	])('stays the last one known when %s, asked once', async (_, answer) => {
		const { search, source } = setUp();
		await search('ada', { sku });
		source.bySku.mockResolvedValue(answer);
		vi.setSystemTime(Date.now() + 31 * DAY);

		await search('ada', { sku });

		expect(await search('ada', { sku })).toEqual(RUNNER);
		expect(source.bySku).toHaveBeenCalledTimes(2);
	});

	it('never stops a search: without the source, the model is still found', async () => {
		const { search, source, maySearch } = await withoutPrice();
		const expected = { model: 'Our own name', estimatedValue: null };
		maySearch.mockResolvedValueOnce(false);
		expect(await search('ada', { sku })).toMatchObject(expected);
		expect(source.bySku).not.toHaveBeenCalled();

		source.bySku.mockRejectedValueOnce(
			new BusinessError('searches_used_up', 'No more')
		);
		expect(await search('ada', { sku })).toMatchObject(expected);

		// Not at each search, which would wait for the same failure and may cost one more.
		expect(await search('ada', { sku })).toMatchObject(expected);
		expect(source.bySku).toHaveBeenCalledTimes(1);

		vi.setSystemTime(Date.now() + 61 * 60_000);
		expect(await search('ada', { sku })).toMatchObject({
			estimatedValue: 120,
		});
	});

	it('is not lost when a new barcode finds the model without it', async () => {
		const { search, source } = setUp();
		await search('ada', { sku });
		source.byBarcode.mockResolvedValue({
			...SOURCED,
			estimatedValue: null,
		});

		await search('ada', { barcode: BARCODE });

		expect(await search('ada', { sku })).toEqual(RUNNER);
	});
});
