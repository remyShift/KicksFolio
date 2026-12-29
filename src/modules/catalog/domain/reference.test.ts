import { isMisspelling, isSameModel } from './reference';

describe('isSameModel', () => {
	it.each(['Air Max 90', 'air max 90', 'Air  Max 90', '  Air  MAX 90 '])(
		'reads "%s" as Air Max 90',
		(model) => {
			expect(isSameModel(model, 'Air Max 90')).toBe(true);
		}
	);

	it('reads the apostrophe of a phone as a plain one', () => {
		expect(isSameModel('Air Force 1 ’07', "Air Force 1 '07")).toBe(true);
		expect(isSameModel('Air Force 1 ‘07', "Air Force 1 '07")).toBe(true);
	});

	it('reads a model of Jordan with or without its brand', () => {
		expect(isSameModel('Jordan 4 Retro', '4 Retro')).toBe(true);
		expect(isSameModel('4 Retro', 'jordan 4 Retro')).toBe(true);
		expect(isSameModel('Air Jordan 4 Retro', '4 Retro')).toBe(true);
		expect(isSameModel('Air Jordan 1 Mid', 'Air  1 Mid')).toBe(true);
		expect(isSameModel('Air 4 Retro', '4 Retro')).toBe(false);
		expect(isSameModel('Jordan 4 Retro', '5 Retro')).toBe(false);
	});

	it('tells two models apart', () => {
		expect(isSameModel('Air Max 90', 'Air Max 95')).toBe(false);
	});
});

describe('isMisspelling', () => {
	it.each([
		['Air Max 1 Pata', 'Air Max 1 Patta'],
		['Air Mxa 90', 'Air Max 90'],
		['Gazele', 'Gazelle'],
		['Dunk Low Pandas', 'Dunk Low Panda'],
		['air max 90', 'Air Max 90'],
		['Air-Max 90', 'Air Max 90'],
		['Chicagoo Lost and Fond', 'Chicago Lost and Found'],
		['Stan Smith Décon', 'Stan Smith Decon'],
		['Airmax 90', 'Air Max 90'],
		['Jordan 4 Retro', '4 Retro'],
		['Air Jordan 4 Retro', '4 Retro'],
		['Air Jordan 1 Mid', 'Air  1 Mid'],
		['Jordan 4 Rétros', '4 Retro'],
	])('takes "%s" for "%s"', (one, other) => {
		expect(isMisspelling(one, other)).toBe(true);
		expect(isMisspelling(other, one)).toBe(true);
	});

	it.each([
		['Air Max 95', 'Air Max 90'],
		['Air Max 90', 'Air Max'],
		['Yeezy 350 V3', 'Yeezy 350 V2'],
		['990v6', '990v5'],
		['Air Max III', 'Air Max II'],
		['Air Max 1 1', 'Air Max 11'],
		['Dunk High', 'Dunk Low'],
		['Dunk Low Panda', 'Air Max 1 Patta'],
		['Samba OG', 'Samba'],
		['Gazelle', 'Samba'],
		// A short word that changes in a long name.
		[
			'Dunk Mid Retro White Black Panda',
			'Dunk Low Retro White Black Panda',
		],
		['Dunk Low Team Red', 'Dunk Low Team Grey'],
		['Gel-Kayano 14 Cream Black', 'Gel-Kayano 14 Cream Blue'],
	])('tells "%s" from "%s"', (one, other) => {
		expect(isMisspelling(one, other)).toBe(false);
		expect(isMisspelling(other, one)).toBe(false);
	});
});
