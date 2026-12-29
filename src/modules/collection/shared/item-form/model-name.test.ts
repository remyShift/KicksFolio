import { namesABrand, namesASize } from './model-name';

describe('namesABrand', () => {
	it.each([
		'Nike Air Max 90',
		'Air Max 90 nike',
		'New Balance 550',
		'550 NEW  BALANCE',
		'Nike-Dunk Low',
		'Nike Air Jordan 1',
	])('finds one in "%s"', (model) => {
		expect(namesABrand(model)).toBe(true);
	});

	it.each([
		'Air Max 90',
		'550',
		'New 550 Balance',
		'Vanson',
		// Jordan is a brand, and the name of its models too.
		'Air Jordan 1',
		'Jordan 11 Retro',
	])('finds none in "%s"', (model) => {
		expect(namesABrand(model)).toBe(false);
	});
});

describe('namesASize', () => {
	it.each([
		'Dunk Low 42 EU',
		'Dunk Low EU 42',
		'Dunk Low 42eu',
		'Dunk Low EU42.5',
		'Dunk Low 42,5 EUR',
		'Dunk Low US 9',
		'Dunk Low (9.5 us)',
		'US 9 Dunk Low',
		'Air Max 95 US 9',
		'Dunk Low taille 42',
		'Dunk Low pointure 42',
		'Dunk Low size 9',
		'Dunk Low EU-42',
		'Dunk Low 42-EU',
		'Dunk Low size: 9',
		'Dunk Low taille : 42',
		'Dunk Low 42 (EU)',
		'Samba 42 2/3 EU',
		'Samba EU 42 2/3',
	])('finds one in "%s"', (model) => {
		expect(namesASize(model)).toBe(true);
	});

	it.each([
		'Dunk Low',
		'Air Max 95',
		'Jordan 11',
		'Air Max 90 US',
		'990v6 Made in USA',
		'Made in US 990',
		'EU 11',
		'Plus 42',
		'Oversize 42',
		// "size?" is a shop.
		'Jordan 4 size? Exclusive',
		'Jordan 4 (US Exclusive)',
		'Jordan 4 - US Exclusive',
	])('finds none in "%s"', (model) => {
		expect(namesASize(model)).toBe(false);
	});
});
