import { BRANDS } from '@/modules/catalog/domain/brand';
import type { Reference } from '@/modules/catalog/domain/reference';

import { BusinessError } from '../../../kernel/business-error';
import {
	type NewReference,
	OTHER_BRAND_ID,
	type References,
} from '../domain/references';

const OTHER_BRAND = { id: OTHER_BRAND_ID, name: 'Other' };

/** For tests. */
export function createMemoryReferences(
	known: Reference[] = []
): References & { byId(id: string): Reference | undefined } {
	const all = [...known];
	const searched = new Set<string>();
	const bySku = (sku: string) =>
		all.find((reference) => reference.sku === sku) ?? null;

	function insert({
		brandId,
		...reference
	}: Omit<NewReference, 'sku'> & { sku: string | null }) {
		const brand = [...BRANDS, OTHER_BRAND].find(({ id }) => id === brandId);
		if (!brand) throw new BusinessError('invalid', 'Unknown brand.');
		const id = crypto.randomUUID();
		all.push({ id, brand, ...reference });
		return id;
	}

	return {
		byId: (id) => all.find((reference) => reference.id === id),
		bySku: async (sku) => bySku(sku),
		async add(reference) {
			if (!bySku(reference.sku)) insert(reference);
		},
		claimModels: async (brandId, gender) =>
			all
				.filter(
					(reference) =>
						reference.brand?.id === brandId &&
						reference.gender === gender
				)
				.map(({ id, model }) => ({ id, model })),
		describe: async (reference) =>
			insert({ ...reference, sku: null, imageUrl: null }),
		async claimPictureSearch(referenceId) {
			const reference = all.find(({ id }) => id === referenceId);
			if (!reference || reference.imageUrl || searched.has(referenceId)) {
				return null;
			}
			searched.add(referenceId);
			return reference;
		},
		async releasePictureSearch(referenceId) {
			searched.delete(referenceId);
		},
		async complete(referenceId, missing) {
			const index = all.findIndex(({ id }) => id === referenceId);
			all[index] = { ...all[index]!, ...missing };
		},
	};
}
