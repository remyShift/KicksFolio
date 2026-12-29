import { BRANDS } from '@/modules/catalog/domain/brand';
import type { Reference } from '@/modules/catalog/domain/reference';

import type { NewReference, References } from '../domain/references';

/** For tests. */
export function createMemoryReferences(known: Reference[] = []): References {
	const all = [...known];
	const searched = new Set<string>();
	const bySku = (sku: string) =>
		all.find((reference) => reference.sku === sku) ?? null;

	function insert({
		brandId,
		...reference
	}: Omit<NewReference, 'sku'> & { sku: string | null }) {
		const id = crypto.randomUUID();
		const brand = BRANDS.find((other) => other.id === brandId);
		all.push({
			id,
			brand: brand ?? { id: brandId, name: 'Other' },
			...reference,
		});
		return id;
	}

	return {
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
