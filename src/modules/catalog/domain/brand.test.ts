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
	it('takes the brand out of the title', () => {
		expect(modelFromTitle('Nike Air Max 90', findBrand('Nike'))).toBe(
			'Air Max 90'
		);
	});

	it('keeps the whole title when the brand is unknown', () => {
		expect(modelFromTitle('Salomon XT-6', null)).toBe('Salomon XT-6');
	});
});
