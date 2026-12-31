import type { Reference } from '@/modules/catalog/domain/reference';
import { RUNNER } from '@/modules/catalog/domain/reference-search.fixtures';

import { toNewReference } from '../../domain/references';
import {
	searchUnavailable,
	type SneakerSource,
} from '../../domain/sneaker-source';
import { createMemoryReferences } from '../../infra/memory-references';
import { completeReference } from './complete-reference';

const DESCRIBED: Reference = {
	...RUNNER,
	id: 'runner',
	sku: null,
	description: null,
	imageUrl: null,
};

/** A search by name leaves these out. */
const BY_NAME = { ...RUNNER, description: null, estimatedValue: null };

const WITH_THIS_SKU: Reference = { ...DESCRIBED, id: 'other', sku: RUNNER.sku };

function setUp(...known: Reference[]) {
	const source = {
		bySku: vi.fn<SneakerSource['bySku']>(async () => ({
			...RUNNER,
			barcodes: ['0123456789012'],
		})),
		byBarcode: vi.fn<SneakerSource['byBarcode']>(),
		refreshPrice: vi.fn(async () => {}),
		byName: vi.fn<SneakerSource['byName']>(async () => [BY_NAME]),
	};
	const maySearch = vi.fn(async (_accountId: string) => true);
	const references = createMemoryReferences(known);
	const complete = completeReference({ references, source, maySearch });
	return { source, maySearch, references, complete };
}

describe('a reference without a picture', () => {
	it('takes the picture, the SKU and the description found by its name', async () => {
		const { complete, references } = setUp(DESCRIBED);

		await complete('ada', 'runner');

		expect(await references.bySku(RUNNER.sku!)).toMatchObject({
			id: 'runner',
			imageUrl: RUNNER.imageUrl,
			description: RUNNER.description,
		});
		expect(await references.byBarcode('0123456789012')).not.toBeNull();
		expect(await references.priceOf(RUNNER.sku!)).toMatchObject({
			value: 120,
		});
	});

	it.each<[string, () => Promise<null>]>([
		['fails', () => Promise.reject(searchUnavailable())],
		['no longer finds it', async () => null],
	])(
		'keeps what its name gave when reading the rest %s',
		async (_, answer) => {
			const { complete, source, references } = setUp(DESCRIBED);
			source.bySku.mockImplementation(answer);

			await complete('ada', 'runner');

			expect(await references.bySku(RUNNER.sku!)).toMatchObject({
				id: 'runner',
				imageUrl: RUNNER.imageUrl,
				description: null,
			});
		}
	);

	it('reads the rest only for an account that may search twice', async () => {
		const { complete, source, maySearch, references } = setUp(DESCRIBED);
		maySearch.mockResolvedValueOnce(true).mockResolvedValueOnce(false);

		await complete('ada', 'runner');

		expect(source.bySku).not.toHaveBeenCalled();
		expect(await references.bySku(RUNNER.sku!)).toMatchObject({
			imageUrl: RUNNER.imageUrl,
		});
	});

	it('leaves the SKU to a reference added while the rest is read', async () => {
		const { complete, source, references } = setUp(DESCRIBED);
		const fill = vi.spyOn(references, 'complete');
		source.bySku.mockImplementation(async () => {
			await references.add(toNewReference(RUNNER)!);
			return { ...RUNNER, barcodes: [] };
		});

		await complete('ada', 'runner');

		expect(fill).toHaveBeenCalledWith('runner', {
			imageUrl: RUNNER.imageUrl,
			description: RUNNER.description,
			sku: null,
		});
	});

	it('takes the description of the same model in the catalogue, for free', async () => {
		const { complete, source, references } = setUp(DESCRIBED, {
			...WITH_THIS_SKU,
			description: 'Known',
		});
		const fill = vi.spyOn(references, 'complete');

		await complete('ada', 'runner');

		expect(fill).toHaveBeenCalledWith('runner', {
			imageUrl: RUNNER.imageUrl,
			description: 'Known',
			sku: null,
		});
		expect(source.bySku).not.toHaveBeenCalled();
	});

	it('is searched by its SKU when it has one', async () => {
		const { complete, source, references } = setUp(WITH_THIS_SKU);

		await complete('ada', 'other');

		expect(source.bySku).toHaveBeenCalledWith(RUNNER.sku);
		expect(source.byName).not.toHaveBeenCalled();
		expect(await references.bySku(RUNNER.sku!)).toMatchObject({
			imageUrl: RUNNER.imageUrl,
		});
		expect(await references.byBarcode('0123456789012')).not.toBeNull();
		expect(await references.priceOf(RUNNER.sku!)).toMatchObject({
			value: 120,
		});
	});

	it('keeps its own description, and leaves its SKU to another', async () => {
		const { complete, references } = setUp(
			{ ...DESCRIBED, description: 'Mine' },
			WITH_THIS_SKU
		);
		const fill = vi.spyOn(references, 'complete');

		await complete('ada', 'runner');

		expect(fill).toHaveBeenCalledWith('runner', {
			imageUrl: RUNNER.imageUrl,
			description: 'Mine',
			sku: null,
		});
	});

	it('is searched once, even when nothing is found', async () => {
		const { complete, source } = setUp(DESCRIBED);
		source.byName.mockResolvedValue([]);

		await Promise.all([
			complete('ada', 'runner'),
			complete('bob', 'runner'),
		]);
		await complete('ada', 'runner');

		expect(source.byName).toHaveBeenCalledTimes(1);
	});

	it('is searched again after a failure, which stops nobody', async () => {
		const log = vi.spyOn(console, 'error').mockImplementation(() => {});
		const { complete, source } = setUp(DESCRIBED);
		source.byName.mockRejectedValueOnce(searchUnavailable());
		source.byName.mockRejectedValueOnce(new Error('unexpected'));

		await complete('ada', 'runner');
		// The source already logs its own.
		expect(log).not.toHaveBeenCalled();
		await complete('ada', 'runner');
		expect(log).toHaveBeenCalledTimes(1);
		await complete('ada', 'runner');

		expect(source.byName).toHaveBeenCalledTimes(3);
	});

	it('waits for an account that may still search', async () => {
		const { complete, source, maySearch } = setUp(DESCRIBED);
		maySearch.mockResolvedValueOnce(false);

		await complete('ada', 'runner');
		expect(source.byName).not.toHaveBeenCalled();

		await complete('bob', 'runner');
		expect(source.byName).toHaveBeenCalledTimes(1);
	});
});

it('leaves a reference that has a picture', async () => {
	const { complete, source, maySearch } = setUp({
		...DESCRIBED,
		imageUrl: RUNNER.imageUrl,
	});

	await complete('ada', 'runner');

	expect(maySearch).not.toHaveBeenCalled();
	expect(source.byName).not.toHaveBeenCalled();
});
