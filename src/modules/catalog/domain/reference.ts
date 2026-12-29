import type { Brand } from './brand';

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
		model.trim().toLowerCase().replace(/[‘’]/g, "'").replace(/\s+/g, ' ');
	return normalize(one) === normalize(other);
}

/** The fewest letters to add, remove, change or swap with the next one, from one to the other. */
function editsBetween(one: string, other: string): number {
	let beforePrevious: number[] = [];
	let previous = Array.from({ length: other.length + 1 }, (_, j) => j);

	for (let i = 1; i <= one.length; i++) {
		const current = [i];
		for (let j = 1; j <= other.length; j++) {
			const isSwapped =
				one[i - 1] === other[j - 2] && one[i - 2] === other[j - 1];
			current[j] = Math.min(
				previous[j]! + 1,
				current[j - 1]! + 1,
				previous[j - 1]! + (one[i - 1] === other[j - 1] ? 0 : 1),
				isSwapped ? beforePrevious[j - 2]! + 1 : Infinity
			);
		}
		[beforePrevious, previous] = [previous, current];
	}
	return previous[other.length]!;
}

const LETTERS_PER_MISTAKE = 8;
const MOST_MISTAKES = 3;

/**
 * Whether two names are the same model with a few letters wrong. A number is never a mistake:
 * the Air Max 90 and 95 are two models.
 */
export function isMisspelling(one: string, other: string): boolean {
	const normalize = (model: string) =>
		model
			.normalize('NFD')
			.replace(/\p{M}/gu, '')
			.toLowerCase()
			.replace(/[^\p{L}\p{N}]+/gu, ' ')
			.trim();
	const numbersIn = (model: string) =>
		(model.match(/\d+|\b[ivx]+\b/g) ?? []).join(' ');

	const [a, b] = [normalize(one), normalize(other)];
	if (numbersIn(a) !== numbersIn(b)) return false;

	const length = Math.min(a.length, b.length);
	const allowed = Math.floor(length / LETTERS_PER_MISTAKE);
	return editsBetween(a, b) <= Math.min(Math.max(allowed, 1), MOST_MISTAKES);
}
