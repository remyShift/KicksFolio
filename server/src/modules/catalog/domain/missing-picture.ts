import {
	isSameModel,
	type Reference,
} from '@/modules/catalog/domain/reference';
import type { FoundReference } from '@/modules/catalog/domain/reference-search';

import { DEFAULT_GENDER, OTHER_BRAND_ID } from './references';

/** What to ask the source for a reference without a SKU. */
export function nameToSearch({ brand, model }: Reference): string {
	const isNamed =
		!brand ||
		brand.id === OTHER_BRAND_ID ||
		model.toLowerCase().includes(brand.name.toLowerCase());
	return isNamed ? model : `${brand.name} ${model}`;
}

/** Everyone will see the picture: null unless a single result can be this reference. */
export function surelyTheSame(
	reference: Reference,
	results: FoundReference[]
): FoundReference | null {
	const matches = results.filter(
		(result) =>
			(result.brand?.id ?? OTHER_BRAND_ID) ===
				(reference.brand?.id ?? OTHER_BRAND_ID) &&
			(result.gender ?? DEFAULT_GENDER) === reference.gender &&
			isSameModel(
				withoutGender(result.model),
				withoutGender(reference.model)
			)
	);
	// Several colours can share one name: nothing says which one it is.
	return matches.length === 1 ? matches[0]! : null;
}

/** "Dunk Low Panda (Women's)" is the model "Dunk Low Panda". */
const withoutGender = (model: string) =>
	model.replace(/\s*\(women['‘’]?s\)$/i, '');
