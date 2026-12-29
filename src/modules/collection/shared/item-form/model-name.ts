import { isInSizeRange, type SizeUnit } from '@/kernel/shoe-size';
import { BRANDS } from '@/modules/catalog';

/** Also the name of its models: the "Air Jordan 1" has no other. */
const BRAND_IN_ITS_MODELS = 'Jordan';

export function namesABrand(model: string): boolean {
	const words = toWords(model);
	return BRANDS.some(
		({ name }) =>
			name !== BRAND_IN_ITS_MODELS && words.includes(toWords(name))
	);
}

function toWords(text: string): string {
	const words = text.toLowerCase().split(/[^\p{L}\p{N}]+/u);
	return ` ${words.join(' ')} `;
}

/** Adidas counts its EU sizes in thirds, as in "42 2/3". */
const NUMBER = String.raw`(?<size>\d+(?:[.,]\d+)?)(?:\s+[12]/3)?`;

/**
 * Read one after the other: in "95 US 9", the unit goes with the number that follows.
 * A word such as "size" only comes before its number: "Jordan 4 size?" names a shop.
 */
const WRITTEN_SIZES = [
	String.raw`(?<unit>us|eur?|size|taille|pointure)[\s:-]*${NUMBER}`,
	String.raw`${NUMBER}(?:\s*|-)(?<unit>us|eur?)`,
	String.raw`${NUMBER}\s*\((?<unit>us|eur?)\)`,
].map(
	(size) =>
		new RegExp(
			String.raw`(?<![\p{L}\p{N}.,])${size}(?![\p{L}\p{N}])`,
			'giu'
		)
);

/** Only with its unit: a number alone is often the model, as in "Air Max 95". */
export function namesASize(model: string): boolean {
	return WRITTEN_SIZES.flatMap((written) => [
		...model.matchAll(written),
	]).some(({ groups }) => {
		const size = Number(groups!.size!.replace(',', '.'));
		return unitsOf(groups!.unit!.toLowerCase()).some((unit) =>
			isInSizeRange(size, unit)
		);
	});
}

function unitsOf(word: string): SizeUnit[] {
	if (word === 'us') return ['US'];
	return word.startsWith('eu') ? ['EU'] : ['US', 'EU'];
}
