import { RUNNER } from '@/modules/catalog/domain/reference-search.fixtures';

import type { SneakerSource } from '../../domain/sneaker-source';
import { createMemoryReferences } from '../../infra/memory-references';
import { searchReference } from './search-reference';

const BARCODE = '0123456789012';

function setUp() {
	const source = {
		bySku: vi.fn<SneakerSource['bySku']>(async (sku) =>
			sku === RUNNER.sku ? RUNNER : null
		),
		byBarcode: vi.fn<SneakerSource['byBarcode']>(async () => RUNNER),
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
