import type { Reference } from '@/modules/catalog/domain/reference';

export type BrandGroup<T> = {
	/** Null when the brand is unknown. */
	brand: string | null;
	entries: T[];
};

/** Groups come in the order in which their first entry comes. */
export function groupByBrand<T>(
	entries: T[],
	referenceOf: (entry: T) => Reference
): BrandGroup<T>[] {
	const groups = new Map<string, BrandGroup<T>>();

	for (const entry of entries) {
		const brand = referenceOf(entry).brand?.name.trim() || null;
		const key = brand?.toLowerCase() ?? '';
		const group = groups.get(key);
		if (group) group.entries.push(entry);
		else groups.set(key, { brand, entries: [entry] });
	}

	return [...groups.values()];
}
