import { findBrand, modelFromTitle } from './brand';

describe('findBrand', () => {
	it.each(['New Balance', 'new balance', ' NEW BALANCE '])(
		'knows "%s"',
		(name) => {
			expect(findBrand(name)).toEqual({ id: 4, name: 'New Balance' });
		}
	);

	it.each(['Salomon', ''])('does not know "%s"', (name) => {
		expect(findBrand(name)).toBeNull();
	});
});

describe('modelFromTitle', () => {
	it.each([
		['Nike Air Max 90', 'Nike', 'Air Max 90'],
		['adidas Samba OG', 'Adidas', 'Samba OG'],
		['ASICS Gel-1130', 'Asics', 'Gel-1130'],
	])('takes the brand out of "%s"', (title, brand, model) => {
		expect(modelFromTitle(title, findBrand(brand))).toBe(model);
	});

	it.each(['Jordan 4 Retro', 'Air Jordan 1 Mid'])(
		'keeps "%s", which has no other name',
		(title) => {
			expect(modelFromTitle(title, findBrand('Jordan'))).toBe(title);
		}
	);

	it('keeps the whole title when the brand is unknown', () => {
		expect(modelFromTitle('Salomon XT-6', null)).toBe('Salomon XT-6');
	});
});
