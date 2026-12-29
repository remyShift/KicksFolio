import { type Brand, BRAND_IN_ITS_MODELS } from './brand';

/** A sneaker model of the catalogue, shared by everyone. */
export type Reference = {
	id: string;
	brand: Brand | null;
	model: string;
	sku: string | null;
	gender: 'men' | 'women' | null;
	description: string | null;
	imageUrl: string | null;
};

/** "Air Force 1 '07" is "air  force 1 ’07", however its owner, or their phone, types it. */
export function isSameModel(one: string, other: string): boolean {
	const normalize = (model: string) =>
		withoutItsBrand(model)
			.trim()
			.toLowerCase()
			.replace(/[‘’]/g, "'")
			.replace(/\s+/g, ' ');
	return normalize(one) === normalize(other);
}

const LETTERS_PER_MISTAKE = 8;
const MOST_MISTAKES = 3;

const mistakesAllowed = (one: string, other: string) =>
	Math.max(
		Math.floor(Math.min(one.length, other.length) / LETTERS_PER_MISTAKE),
		1
	);

/**
 * Whether two names are the same model with a few letters wrong. They are counted in each word:
 * in a long name, "Low" would pass for a misspelled "Mid". A number is never a mistake: the
 * Air Max 90 and 95 are two models.
 */
export function isMisspelling(one: string, other: string): boolean {
	const normalize = (model: string) =>
		withoutItsBrand(model)
			.normalize('NFD')
			.replace(/\p{M}/gu, '')
			.toLowerCase()
			.replace(/[^\p{L}\p{N}]+/gu, ' ')
			.trim();
	const numbersIn = (model: string) =>
		(model.match(/\d+|\b[ivx]+\b/g) ?? []).join(' ');

	const [a, b] = [normalize(one), normalize(other)];
	if (numbersIn(a) !== numbersIn(b)) return false;
	if (a.replaceAll(' ', '') === b.replaceAll(' ', '')) return true;

	const [words, otherWords] = [a.split(' '), b.split(' ')];
	if (words.length !== otherWords.length) return false;

	const mistakes = words.map((word, index) =>
		editsBetween(word, otherWords[index]!)
	);
	return (
		mistakes.every(
			(count, index) =>
				count <= mistakesAllowed(words[index]!, otherWords[index]!)
		) &&
		mistakes.reduce((total, count) => total + count, 0) <=
			Math.min(mistakesAllowed(a, b), MOST_MISTAKES)
	);
}

/** The fewest letters to add, remove, change or swap with the next one, from one to the other. */
function editsBetween(one: string, other: string): number {
	let beforePrevious: number[] = [];
	let previous = Array.from(
		{ length: other.length + 1 },
		(_, column) => column
	);

	for (let row = 1; row <= one.length; row++) {
		const current = [row];
		for (let column = 1; column <= other.length; column++) {
			const isSwapped =
				one[row - 1] === other[column - 2] &&
				one[row - 2] === other[column - 1];
			current[column] = Math.min(
				previous[column]! + 1,
				current[column - 1]! + 1,
				previous[column - 1]! +
					(one[row - 1] === other[column - 1] ? 0 : 1),
				isSwapped ? beforePrevious[column - 2]! + 1 : Infinity
			);
		}
		[beforePrevious, previous] = [previous, current];
	}
	return previous[other.length]!;
}

/**
 * The search used to take only "Jordan" out: "Jordan 4 Retro" is in the catalogue as "4 Retro",
 * and "Air Jordan 1 Mid" as "Air  1 Mid", with the two spaces that were around it.
 */
function withoutItsBrand(model: string): string {
	return model.replace(
		new RegExp(
			`\\b(?:air\\s+)?${BRAND_IN_ITS_MODELS}\\b|^air(?=\\s{2}\\d)`,
			'i'
		),
		''
	);
}
