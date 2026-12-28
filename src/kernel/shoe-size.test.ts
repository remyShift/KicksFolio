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
		expect(convertSize(eu, 'EU', 'US', 'men')).toBe(us);
		expect(convertSize(us, 'US', 'EU', 'men')).toBe(eu);
	});

	it.each([
		[35, 4.5],
		[39, 8],
		[42, 10],
		[50, 17],
	])('matches EU %d and US women %d', (eu, us) => {
		expect(convertSize(eu, 'EU', 'US', 'women')).toBe(us);
		expect(convertSize(us, 'US', 'EU', 'women')).toBe(eu);
	});

	it('keeps a size already in the right unit, even outside the chart', () => {
		expect(convertSize(37, 'EU', 'EU', 'men')).toBe(37);
	});

	it.each([
		[37, 'EU', 'men'],
		[3, 'US', 'women'],
		[16, 'US', 'men'],
	] as const)('refuses %d %s for %s', (size, unit, gender) => {
		const other = unit === 'EU' ? 'US' : 'EU';

		expect(() => convertSize(size, unit, other, gender)).toThrow(
			`Taille ${size} ${unit}`
		);
	});
});

describe('isSize', () => {
	it.each([
		[42, 'EU', 'men', true],
		[37, 'EU', 'men', false],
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
	});

	it('guesses the unit when there is none', () => {
		expect(toBothUnits(10, 'men')).toEqual({ eu: 44, us: 10 });
		expect(toBothUnits(44, 'men')).toEqual({ eu: 44, us: 10 });
	});

	it('refuses a size outside the chart', () => {
		expect(() => toBothUnits(41.5, 'men', 'EU')).toThrow('non supportée');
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
