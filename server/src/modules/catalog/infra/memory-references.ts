import { BRANDS } from '@/modules/catalog/domain/brand';
import type { Reference } from '@/modules/catalog/domain/reference';

import type { References } from '../domain/references';

/** For tests. */
export function createMemoryReferences(): References {
	const all: Reference[] = [];
	const find = (sku: string) =>
		all.find((reference) => reference.sku === sku) ?? null;

	return {
		bySku: async (sku) => find(sku),
		async add({ brandId, ...reference }) {
			if (find(reference.sku)) return;
			const brand = BRANDS.find(({ id }) => id === brandId);
			all.push({
				id: crypto.randomUUID(),
				brand: brand ?? { id: brandId, name: 'Other' },
				...reference,
			});
		},
	};
}
