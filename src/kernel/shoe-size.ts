export type SizeUnit = 'US' | 'EU';

export type Gender = 'men' | 'women';

const GENDERS: Gender[] = ['men', 'women'];

/** The sizes of Nike, where a US size has one EU size. */
const NIKE_SIZES = [
	{ usMen: 3, usWomen: 4.5, eu: 35 },
	{ usMen: 3.5, usWomen: 5, eu: 35.5 },
	{ usMen: 4, usWomen: 5.5, eu: 36 },
	{ usMen: 4.5, usWomen: 6, eu: 36.5 },
	{ usMen: 5, usWomen: 6.5, eu: 37.5 },
	{ usMen: 5.5, usWomen: 7, eu: 38 },
	{ usMen: 6, usWomen: 7.5, eu: 38.5 },
	{ usMen: 6.5, usWomen: 8, eu: 39 },
	{ usMen: 7, usWomen: 8.5, eu: 40 },
	{ usMen: 7.5, usWomen: 9, eu: 40.5 },
	{ usMen: 8, usWomen: 9.5, eu: 41 },
	{ usMen: 8.5, usWomen: 10, eu: 42 },
	{ usMen: 9, usWomen: 10.5, eu: 42.5 },
	{ usMen: 9.5, usWomen: 11, eu: 43 },
	{ usMen: 10, usWomen: 11.5, eu: 44 },
	{ usMen: 10.5, usWomen: 12, eu: 44.5 },
	{ usMen: 11, usWomen: 12.5, eu: 45 },
	{ usMen: 11.5, usWomen: 13, eu: 45.5 },
	{ usMen: 12, usWomen: 13.5, eu: 46 },
	{ usMen: 12.5, usWomen: 14, eu: 47 },
	{ usMen: 13, usWomen: 14.5, eu: 47.5 },
	{ usMen: 13.5, usWomen: 15, eu: 48 },
	{ usMen: 14, usWomen: 15.5, eu: 48.5 },
	{ usMen: 14.5, usWomen: 16, eu: 49 },
	{ usMen: 15, usWomen: 16.5, eu: 49.5 },
	{ usMen: 15.5, usWomen: 17, eu: 50 },
];

/** The EU sizes that Nike does not make, as New Balance and Asics read them. */
const OTHER_EU_SIZES = [
	{ usMen: 4.5, usWomen: 6, eu: 37 },
	{ usMen: 6.5, usWomen: 8, eu: 39.5 },
	{ usMen: 8, usWomen: 9.5, eu: 41.5 },
	{ usMen: 9.5, usWomen: 11, eu: 43.5 },
	{ usMen: 12, usWomen: 13.5, eu: 46.5 },
];

/** The first match counts: a US size becomes the EU size of Nike. */
const SIZE_CHART = [...NIKE_SIZES, ...OTHER_EU_SIZES];

type SizeChartRow = (typeof SIZE_CHART)[number];

/** The smallest and the largest size of the chart, men and women together. */
export function sizeRange(unit: SizeUnit): [min: number, max: number] {
	const sizes = SIZE_CHART.flatMap((row) => [
		readSize(row, unit, 'men'),
		readSize(row, unit, 'women'),
	]);
	return [Math.min(...sizes), Math.max(...sizes)];
}

function readSize(row: SizeChartRow, unit: SizeUnit, gender: Gender): number {
	if (unit === 'EU') return row.eu;
	return gender === 'men' ? row.usMen : row.usWomen;
}

export function isInSizeRange(size: number, unit: SizeUnit): boolean {
	const [min, max] = sizeRange(unit);
	return size >= min && size <= max;
}

export function isSize(size: number, unit: SizeUnit, gender: Gender): boolean {
	return SIZE_CHART.some((row) => readSize(row, unit, gender) === size);
}

/** Throws when the size is not in the chart. */
export function convertSize(
	size: number,
	{ from, to, gender }: { from: SizeUnit; to: SizeUnit; gender: Gender }
): number {
	if (from === to) return size;

	const row = SIZE_CHART.find((row) => readSize(row, from, gender) === size);

	if (!row) {
		throw new Error(
			`Taille ${size} ${from} ${
				gender === 'women' ? 'femme' : 'homme'
			} non supportée. Veuillez utiliser une taille valide.`
		);
	}

	return readSize(row, to, gender);
}

/**
 * For a size that does not say men or women: the men sizes come first, the
 * others exist for women only. Null when the chart does not have it.
 */
export function convertAnySize(
	size: number,
	from: SizeUnit,
	to: SizeUnit
): number | null {
	if (from === to) return size;
	const gender = GENDERS.find((gender) => isSize(size, from, gender));
	return gender ? convertSize(size, { from, to, gender }) : null;
}

/** The unit of a size stored without one. US and EU sizes do not overlap. */
export function guessSizeUnit(size: number): SizeUnit {
	return isInSizeRange(size, 'US') ? 'US' : 'EU';
}

/** Throws when the size is not in the chart. */
export function toBothUnits(
	size: number,
	gender: Gender,
	unit: SizeUnit = guessSizeUnit(size)
): { eu: number; us: number } {
	return {
		eu: convertSize(size, { from: unit, to: 'EU', gender }),
		us: convertSize(size, { from: unit, to: 'US', gender }),
	};
}

export function formatSize(size: number, unit: SizeUnit): string {
	return size > 0 ? `${size} ${unit}` : 'N/A';
}
