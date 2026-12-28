import type { SizeUnit } from '@/kernel/shoe-size';
import type { Reference } from '@/modules/catalog/domain/reference';

type SharedStatus = 'rocking' | 'selling' | 'stocking';

/** What a visitor sees of an item. What its owner paid stays with them. */
export type SharedItem = {
	id: string;
	condition: number;
	status: SharedStatus;
	photos: { id: string; url: string }[];
	estimatedValue: number | null;
	details: {
		reference: Reference;
		size: Record<SizeUnit, number>;
		hasOriginalBox: boolean;
		isDeadstock: boolean;
	};
};

export type SharedOwner = {
	id: string;
	username: string;
	pictureUrl: string | null;
	/** Null when they keep it private. */
	instagram: string | null;
};

/** What a link shows. */
export type SharedCollection = {
	owner: SharedOwner;
	items: SharedItem[];
};

/** Which items a link shows. No value for a criterion means all of them. */
export type ShareFilters = {
	brands: string[];
	/** Read in both units, which have no size in common. */
	sizes: number[];
	conditions: number[];
	statuses: SharedStatus[];
};

const accepts = <T>(values: T[], ...candidates: (T | undefined)[]) =>
	values.length === 0 || values.some((value) => candidates.includes(value));

export function keepShared(
	items: SharedItem[],
	{ brands, sizes, conditions, statuses }: ShareFilters
): SharedItem[] {
	return items.filter(
		({ condition, status, details: { reference, size } }) =>
			accepts(brands, reference.brand?.name) &&
			accepts(sizes, size.EU, size.US) &&
			accepts(conditions, condition) &&
			accepts(statuses, status)
	);
}
