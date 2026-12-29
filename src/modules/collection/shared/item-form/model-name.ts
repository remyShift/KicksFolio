import { isInSizeRange, type SizeUnit } from '@/kernel/shoe-size';
import { BRANDS } from '@/modules/catalog';

/** Also the name of its models: the "Air Jordan 1" has no other. */
const BRAND_IN_ITS_MODELS = 'Jordan';

const toWords = (text: string) =>
	` ${text
		.toLowerCase()
		.split(/[^\p{L}\p{N}]+/u)
		.join(' ')} `;

export function namesABrand(model: string): boolean {
	const words = toWords(model);
	return BRANDS.some(
		({ name }) =>
			name !== BRAND_IN_ITS_MODELS && words.includes(toWords(name))
	);
}

const NUMBER = String.raw`(?<size>\d+(?:[.,]\d+)?)`;
const UNIT = '(?<unit>us|eur?|size|taille|pointure)';

/** Read one after the other: in "95 US 9", the unit goes with the number that follows. */
const WRITTEN_SIZES = [`${UNIT}\\s*${NUMBER}`, `${NUMBER}\\s*${UNIT}`].map(
	(size) =>
		new RegExp(`(?<![\\p{L}\\p{N}.,])${size}(?![\\p{L}\\p{N}])`, 'giu')
);

function unitsOf(word: string): SizeUnit[] {
	if (word === 'us') return ['US'];
	return word.startsWith('eu') ? ['EU'] : ['US', 'EU'];
}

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
