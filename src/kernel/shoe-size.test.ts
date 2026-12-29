import {
	convertSize,
	formatSize,
	guessSizeUnit,
	isSize,
	sizeRange,
	toBothUnits,
} from './shoe-size';

describe('convertSize', () => {
	it.each([
		[35, 3],
		[38.5, 6],
		[42, 8.5],
		[47.5, 13],
		[50, 15.5],
	])('matches EU %d and US men %d', (eu, us) => {
		expect(convertSize(eu, { from: 'EU', to: 'US', gender: 'men' })).toBe(
			us
		);
		expect(convertSize(us, { from: 'US', to: 'EU', gender: 'men' })).toBe(
			eu
		);
	});

	it.each([
		[35, 4.5],
		[39, 8],
		[42, 10],
		[50, 17],
	])('matches EU %d and US women %d', (eu, us) => {
		expect(convertSize(eu, { from: 'EU', to: 'US', gender: 'women' })).toBe(
			us
		);
		expect(convertSize(us, { from: 'US', to: 'EU', gender: 'women' })).toBe(
			eu
		);
	});

	it.each([
		[37, 4.5, 36.5],
		[39.5, 6.5, 39],
		[41.5, 8, 41],
		[43.5, 9.5, 43],
		[46.5, 12, 46],
	])('reads EU %d as US men %d, which is EU %d first', (eu, us, nike) => {
		expect(convertSize(eu, { from: 'EU', to: 'US', gender: 'men' })).toBe(
			us
		);
		expect(convertSize(eu, { from: 'EU', to: 'US', gender: 'women' })).toBe(
			us + 1.5
		);
		expect(convertSize(us, { from: 'US', to: 'EU', gender: 'men' })).toBe(
			nike
		);
	});

	it('knows every half size of the EU range', () => {
		for (let size = 35; size <= 50; size += 0.5) {
			expect(isSize(size, 'EU', 'men')).toBe(true);
		}
	});

	it('keeps a size already in the right unit, even outside the chart', () => {
		expect(convertSize(51, { from: 'EU', to: 'EU', gender: 'men' })).toBe(
			51
		);
	});

	it.each([
		[51, 'EU', 'men'],
		[3, 'US', 'women'],
		[16, 'US', 'men'],
	] as const)('refuses %d %s for %s', (size, unit, gender) => {
		const other = unit === 'EU' ? 'US' : 'EU';

		expect(() =>
			convertSize(size, { from: unit, to: other, gender })
		).toThrow(`Taille ${size} ${unit}`);
	});
});

describe('isSize', () => {
	it.each([
		[42, 'EU', 'men', true],
		[41.5, 'EU', 'men', true],
		[41.2, 'EU', 'men', false],
		[3, 'US', 'men', true],
		[3, 'US', 'women', false],
	] as const)('%d %s for %s: %s', (size, unit, gender, expected) => {
		expect(isSize(size, unit, gender)).toBe(expected);
	});
});

describe('sizeRange', () => {
	it('covers men and women', () => {
		expect(sizeRange('EU')).toEqual([35, 50]);
		expect(sizeRange('US')).toEqual([3, 17]);
	});
});

describe('guessSizeUnit', () => {
	it.each([
		[3, 'US'],
		[17, 'US'],
		[17.5, 'EU'],
		[35, 'EU'],
	])('reads %d as %s', (size, unit) => {
		expect(guessSizeUnit(size)).toBe(unit);
	});
});

describe('toBothUnits', () => {
	it('uses the given unit', () => {
		expect(toBothUnits(44.5, 'men', 'EU')).toEqual({ eu: 44.5, us: 10.5 });
		expect(toBothUnits(12, 'women', 'US')).toEqual({ eu: 44.5, us: 12 });
		expect(toBothUnits(41.5, 'men', 'EU')).toEqual({ eu: 41.5, us: 8 });
	});

	it('guesses the unit when there is none', () => {
		expect(toBothUnits(10, 'men')).toEqual({ eu: 44, us: 10 });
		expect(toBothUnits(44, 'men')).toEqual({ eu: 44, us: 10 });
	});

	it('refuses a size outside the chart', () => {
		expect(() => toBothUnits(51, 'men', 'EU')).toThrow('non supportée');
	});
});

describe('formatSize', () => {
	it('shows the size with its unit', () => {
		expect(formatSize(42.5, 'EU')).toBe('42.5 EU');
		expect(formatSize(9, 'US')).toBe('9 US');
	});

	it.each([0, -1, NaN])('shows N/A for %d', (size) => {
		expect(formatSize(size, 'EU')).toBe('N/A');
	});
});
