import { RUNNER } from '@/modules/catalog/domain/reference-search.fixtures';

import { toNewReference } from './references';

describe('a sneaker found outside', () => {
	it('joins the catalogue without its price', () => {
		expect(toNewReference(RUNNER)).toEqual({
			brandId: 1,
			model: 'Test Runner 1',
			sku: 'TEST01-001',
			gender: 'men',
			description: 'Made up',
			imageUrl: 'https://images.test/runner.jpg',
		});
	});

	it('is of the brand "Other" and for men when nothing says more', () => {
		expect(
			toNewReference({ ...RUNNER, brand: null, gender: null })
		).toMatchObject({ brandId: 10, gender: 'men' });
	});

	it.each([
		['a SKU, since nobody could find it again', { sku: null }],
		['a model', { model: '' }],
	])('does not join it without %s', (_, missing) => {
		expect(toNewReference({ ...RUNNER, ...missing })).toBeNull();
	});
});
