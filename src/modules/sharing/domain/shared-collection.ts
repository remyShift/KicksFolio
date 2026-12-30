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

/** What a visitor sees of a garment. */
export type SharedGarment = {
	id: string;
	type: 'top' | 'outerwear' | 'bottom' | 'one_piece' | 'accessory';
	color: string;
	name: string | null;
	brand: { name: string; isVerified: boolean } | null;
	isUnbranded: boolean;
	/** The one of its label. */
	size: string | null;
	hasTags: boolean;
	condition: number | null;
	status: SharedStatus | null;
	photos: { id: string; url: string }[];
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
	clothes: SharedGarment[];
};

export const SHARED_KINDS = ['sneakers', 'clothes'] as const;

/** Which items a link shows. No value for a criterion means all of them. */
export type ShareFilters = {
	/** Only sneakers when it says nothing, like the links from before the clothes. */
	kinds?: (typeof SHARED_KINDS)[number][];
	brands: string[];
	/** Read in both units, which have no size in common. */
	sizes: number[];
	conditions: number[];
	statuses: SharedStatus[];
};

const accepts = <T>(values: T[], ...candidates: (T | null | undefined)[]) =>
	values.length === 0 || values.some((value) => candidates.includes(value));

export function keepShared(
	{ owner, items, clothes }: SharedCollection,
	filters: ShareFilters
): SharedCollection {
	const { kinds = ['sneakers'] } = filters;
	return {
		owner,
		items: kinds.includes('sneakers') ? keepSneakers(items, filters) : [],
		clothes: kinds.includes('clothes') ? keepClothes(clothes, filters) : [],
	};
}

const keepClothes = (
	clothes: SharedGarment[],
	{ brands, conditions, statuses }: ShareFilters
) =>
	clothes.filter(
		({ brand, condition, status }) =>
			accepts(brands, brand?.name) &&
			accepts(conditions, condition) &&
			accepts(statuses, status)
	);

const keepSneakers = (
	items: SharedItem[],
	{ brands, sizes, conditions, statuses }: ShareFilters
) =>
	items.filter(
		({ condition, status, details: { reference, size } }) =>
			accepts(brands, reference.brand?.name) &&
			accepts(sizes, size.EU, size.US) &&
			accepts(conditions, condition) &&
			accepts(statuses, status)
	);
