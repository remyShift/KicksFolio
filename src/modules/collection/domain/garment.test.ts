import { toLabelSize } from './garment';

describe('the size of a label', () => {
	it.each([
		['M', 'M'],
		[' xl ', 'XL'],
		['XXXXL', '4XL'],
		['2XL', 'XXL'],
		['2XS', 'XXS'],
		['5XL', '5XL'],
		['S/M', 'S/M'],
		['xl/2xl', 'XL/XXL'],
		['TU', 'ONE SIZE'],
		['42', '42'],
		['36/38', '36/38'],
		['7 1/2', '7 1/2'],
		['7 3/8', '7 3/8'],
		['w32 l34', 'W32 L34'],
		['W32/L34', 'W32 L34'],
		['W32L34', 'W32 L34'],
		['W32', 'W32'],
		['S / M', 'S/M'],
	])('reads "%s" as %s', (typed, size) => {
		expect(toLabelSize(typed)).toBe(size);
	});

	it.each(['huge', '', '7 2/8', 'S/huge'])('refuses "%s"', (typed) => {
		expect(toLabelSize(typed)).toBeNull();
	});
});
