import { createRecordedSource } from './recorded-source';

const RUNNER = {
	brand: { id: 1, name: 'Nike' },
	model: 'Test Runner 1',
	sku: 'TEST01-001',
	gender: 'men' as const,
	description: 'Made up',
	imageUrl: null,
	estimatedValue: 120,
	barcodes: ['123456789012'],
};

it('finds a recorded sneaker by its SKU', async () => {
	const source = createRecordedSource([RUNNER]);

	expect(await source.bySku('TEST01-001')).toEqual(RUNNER);
});

it('gives null for a sneaker that is not recorded', async () => {
	const source = createRecordedSource([RUNNER]);

	expect(await source.bySku('NOPE-000')).toBeNull();
});

it('finds a sneaker by the barcode of a size, with the zero that a camera adds', async () => {
	const source = createRecordedSource([RUNNER]);

	expect(await source.byBarcode('0123456789012')).toEqual(RUNNER);
});

it('finds by its name a sneaker that someone described by hand', async () => {
	const other = { ...RUNNER, model: 'Paper Court', sku: 'TEST01-002' };
	const source = createRecordedSource([RUNNER, other]);

	expect(await source.byName('nike test runner 1')).toEqual([RUNNER]);
});
