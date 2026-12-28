import { initialValues } from './initial-values';

describe('initialValues', () => {
	it('starts from what the search found', () => {
		const found = {
			brand: { id: 1, name: 'Nike' },
			model: 'Test Runner 1',
			sku: 'TEST01-001',
			gender: 'women',
			description: 'Made up',
			imageUrl: 'https://images.test/runner.jpg',
			estimatedValue: 120,
		} as const;

		expect(initialValues(found)).toMatchObject({
			photos: [{ uri: 'https://images.test/runner.jpg' }],
			model: 'Test Runner 1',
			brandId: '1',
			status: 'stocking',
			description: 'Made up',
			isForWomen: true,
		});
	});
});
