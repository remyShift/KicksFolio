import type { Reference } from '@/modules/catalog/domain/reference';
import type { FoundReference } from '@/modules/catalog/domain/reference-search';
import { RUNNER } from '@/modules/catalog/domain/reference-search.fixtures';

import { nameToSearch, surelyTheSame } from './missing-picture';
import { OTHER_BRAND_ID } from './references';

const DESCRIBED: Reference = {
	...RUNNER,
	id: 'runner',
	sku: null,
	description: null,
	imageUrl: null,
};

describe('the name to search', () => {
	it('starts with the brand, unless it is unknown', () => {
		expect(nameToSearch(DESCRIBED)).toBe('Nike Test Runner 1');
		expect(
			nameToSearch({
				...DESCRIBED,
				brand: { id: OTHER_BRAND_ID, name: 'Other' },
			})
		).toBe('Test Runner 1');
	});

	it('does not say Jordan twice', () => {
		const jordan = { ...DESCRIBED, brand: { id: 6, name: 'Jordan' } };

		expect(nameToSearch({ ...jordan, model: '4 Retro' })).toBe(
			'Jordan 4 Retro'
		);
		expect(nameToSearch({ ...jordan, model: 'Jordan 4 Retro' })).toBe(
			'Jordan 4 Retro'
		);
		expect(nameToSearch({ ...jordan, model: 'Air Jordan 4' })).toBe(
			'Air Jordan 4'
		);
	});
});

describe('the sneaker that is surely the same', () => {
	it('has the brand, the model and the gender', () => {
		const another = { ...RUNNER, model: 'Test Runner 1 Low' };

		expect(surelyTheSame(DESCRIBED, [another, RUNNER])).toBe(RUNNER);
	});

	it('is found with or without Jordan in its model', () => {
		const brand = { id: 6, name: 'Jordan' };
		const found = { ...RUNNER, brand, model: '4 Retro' };

		expect(
			surelyTheSame({ ...DESCRIBED, brand, model: 'Jordan 4 Retro' }, [
				found,
			])
		).toBe(found);
	});

	it('may say "Women\'s" in its model', () => {
		const forWomen: FoundReference = {
			...RUNNER,
			model: "Test Runner 1 (Women's)",
			gender: 'women',
		};

		expect(
			surelyTheSame({ ...DESCRIBED, gender: 'women' }, [RUNNER, forWomen])
		).toBe(forWomen);
	});

	it.each<[string, FoundReference[]]>([
		['nothing', []],
		['another model', [{ ...RUNNER, model: 'Test Runner 1 Low' }]],
		['another brand', [{ ...RUNNER, brand: { id: 2, name: 'Adidas' } }]],
		['an unknown brand', [{ ...RUNNER, brand: null }]],
		['the model for women', [{ ...RUNNER, gender: 'women' }]],
		['two colours of one name', [RUNNER, { ...RUNNER, sku: 'TEST01-002' }]],
	])('is none of %s', (_, results) => {
		expect(surelyTheSame(DESCRIBED, results)).toBeNull();
	});
});
