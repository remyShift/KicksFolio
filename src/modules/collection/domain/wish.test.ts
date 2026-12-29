import { isWished, sortByModel, type Wish } from './wish';

function wish(id: string, model: string): Wish {
	return {
		reference: {
			id,
			model,
			brand: null,
			sku: null,
			gender: null,
			description: null,
			imageUrl: null,
		},
		addedAt: '2026-01-01T00:00:00Z',
	};
}

describe('isWished', () => {
	it('finds a reference among the wishes', () => {
		const wishes = [wish('dunk', 'Dunk Low'), wish('gel', 'Gel-Kayano 14')];

		expect(isWished(wishes, 'gel')).toBe(true);
		expect(isWished(wishes, 'samba')).toBe(false);
		expect(isWished([], 'gel')).toBe(false);
	});
});

describe('sortByModel', () => {
	it('sorts by model without touching the original list', () => {
		const wishes = [
			wish('1', 'Samba OG'),
			wish('2', 'air force 1'),
			wish('3', 'Dunk Low'),
		];

		expect(
			sortByModel(wishes).map(({ reference }) => reference.model)
		).toEqual(['air force 1', 'Dunk Low', 'Samba OG']);
		expect(wishes[0].reference.model).toBe('Samba OG');
	});
});
