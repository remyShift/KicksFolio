import type { SizeUnit } from '@/kernel/shoe-size';

import { type Item, ITEM_STATUSES, type ItemStatus } from './item';

/** At most one choice per criterion. A size is read in the unit on display. */
export type ItemFilters = {
	brand?: string;
	size?: number;
	condition?: number;
	status?: ItemStatus;
};

export type FilterOptions = {
	[Criterion in keyof ItemFilters]-?: NonNullable<ItemFilters[Criterion]>[];
};

export type SortKey = 'name' | 'brand' | 'size' | 'condition' | 'value';

export type ItemSort = {
	key: SortKey;
	descending: boolean;
};

const brandName = (item: Item) => item.details.reference.brand?.name;

export function filterItems(
	items: Item[],
	{ brand, size, condition, status }: ItemFilters,
	unit: SizeUnit
): Item[] {
	return items.filter(
		(item) =>
			(brand === undefined || brandName(item) === brand) &&
			(size === undefined || item.details.size[unit] === size) &&
			(condition === undefined || item.condition === condition) &&
			(status === undefined || item.status === status)
	);
}

const COMPARATORS: Record<
	SortKey,
	(a: Item, b: Item, unit: SizeUnit) => number
> = {
	name: (a, b) =>
		a.details.reference.model.localeCompare(b.details.reference.model),
	brand: (a, b) => (brandName(a) ?? '').localeCompare(brandName(b) ?? ''),
	size: (a, b, unit) => a.details.size[unit] - b.details.size[unit],
	condition: (a, b) => a.condition - b.condition,
	value: (a, b) => (a.estimatedValue ?? 0) - (b.estimatedValue ?? 0),
};

export function sortItems(
	items: Item[],
	{ key, descending }: ItemSort,
	unit: SizeUnit
): Item[] {
	const direction = descending ? -1 : 1;
	return [...items].sort((a, b) => direction * COMPARATORS[key](a, b, unit));
}

/** Choosing the same key again reverses the order. */
export function toggleSort(current: ItemSort, key: SortKey): ItemSort {
	return {
		key,
		descending: current.key === key && !current.descending,
	};
}

/** The choices that keep at least one item. */
export function filterOptions(items: Item[], unit: SizeUnit): FilterOptions {
	const unique = <T>(values: T[]) => [...new Set(values)];

	return {
		brand: unique(items.flatMap((item) => brandName(item) ?? [])).sort(),
		size: unique(items.map((item) => item.details.size[unit]))
			.filter((size) => size > 0)
			.sort((a, b) => a - b),
		condition: unique(items.map((item) => item.condition))
			.filter((condition) => condition > 0)
			.sort((a, b) => b - a),
		status: ITEM_STATUSES.filter((status) =>
			items.some((item) => item.status === status)
		),
	};
}
