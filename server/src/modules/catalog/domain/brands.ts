import type { Brand } from '@/modules/catalog/domain/brand';

/** The brands that the catalogue knows, without the one that stands for all the others. */
export type Brands = { list(): Promise<Brand[]> };

export const isBrandName = (typed: string) => toKey(typed) !== '';

export function findBrand(brands: Brand[], typed: string): Brand | null {
	const wanted = toKey(typed);
	return brands.find(({ name }) => toKey(name) === wanted) ?? null;
}

const MAX_SUGGESTIONS = 10;

export function searchBrands(brands: Brand[], typed: string): Brand[] {
	const wanted = toKey(typed);
	if (!wanted) return [];
	const placeIn = ({ name }: Brand) => toKey(name).indexOf(wanted);
	return brands
		.filter((brand) => placeIn(brand) >= 0)
		.sort(
			(a, b) =>
				Math.sign(placeIn(a)) - Math.sign(placeIn(b)) ||
				a.name.length - b.name.length
		)
		.slice(0, MAX_SUGGESTIONS);
}

/** Empty without a letter nor a number. The same for "Stüssy" and "STUSSY", "Arc'teryx" and "arcteryx". */
const toKey = (name: string) =>
	name
		.normalize('NFD')
		.toLowerCase()
		// Unlike the accents, it does not come apart.
		.replaceAll('ø', 'o')
		.replace(/[^\p{L}\p{N}]/gu, '');
