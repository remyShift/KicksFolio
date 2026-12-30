import { findBrand, searchBrands } from './brands';

const named = (...names: string[]) =>
	names.map((name, index) => ({ id: index + 1, name }));
const BRANDS = named('Nike', "Arc'teryx", 'H&M', 'Stüssy', 'Norrøna', 'Sœur');

describe('a typed brand', () => {
	it.each([
		['arcteryx', "Arc'teryx"],
		['Stussy', 'Stüssy'],
		['Norrona', 'Norrøna'],
		['Soeur', 'Sœur'],
	])('is known when someone writes "%s"', (typed, name) => {
		expect(findBrand(BRANDS, typed)?.name).toBe(name);
	});
});

describe('a search of brands', () => {
	const search = (typed: string, names: string[]) =>
		searchBrands(named(...names), typed).map(({ name }) => name);

	it('gives the ones that start with it, then the ones that hold it', () => {
		expect(search('fear', ['No Fear', 'Nike', 'Fear of God'])).toEqual([
			'Fear of God',
			'No Fear',
		]);
	});

	it('gives the shortest name first, the closest to what is typed', () => {
		expect(search('on', ['Only & Sons', 'On', 'Only'])).toEqual([
			'On',
			'Only',
			'Only & Sons',
		]);
	});

	it('gives ten brands at most', () => {
		const names = Array.from(
			{ length: 11 },
			(_, index) => `Brand ${index}`
		);

		expect(search('brand', names)).toHaveLength(10);
	});

	it.each(['', '?'])('gives nothing for "%s"', (typed) => {
		expect(search(typed, ['Nike'])).toEqual([]);
	});
});
