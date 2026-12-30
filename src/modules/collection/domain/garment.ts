import type { ItemStatus, Photo } from './item';

export const GARMENT_TYPES = [
	'top',
	'outerwear',
	'bottom',
	'one_piece',
	'accessory',
] as const;

export type GarmentType = (typeof GARMENT_TYPES)[number];

/** The main one. `multicolor` when none stands out. */
export const GARMENT_COLORS = [
	'black',
	'white',
	'grey',
	'beige',
	'brown',
	'red',
	'orange',
	'yellow',
	'green',
	'blue',
	'purple',
	'pink',
	'multicolor',
] as const;

export type GarmentColor = (typeof GARMENT_COLORS)[number];

const LETTERS = '(X{0,3}S|M|X{0,3}L|[4-6]XL)';

/** The same size, written in another way. */
const SAME_SIZES: Record<string, string> = {
	TU: 'ONE SIZE',
	'2XL': 'XXL',
	'3XL': 'XXXL',
};

const LABEL_SIZES = [
	new RegExp(`^${LETTERS}(/${LETTERS})?$`),
	/^\d{1,3}(\/\d{1,3})?$/,
	/^ONE SIZE$/,
	// Of a cap.
	/^\d [1-7]\/8$/,
	// The waist and the length of trousers.
	/^W\d{2} L\d{2}$/,
];

/** Null when no label has it. */
export function toLabelSize(typed: string): string | null {
	const written = typed.trim().toUpperCase();
	const size = SAME_SIZES[written] ?? written;
	return LABEL_SIZES.some((form) => form.test(size)) ? size : null;
}

/** One piece of clothing I own. */
export type Garment = {
	id: string;
	addedAt: string;
	type: GarmentType;
	color: GarmentColor;
	name: string | null;
	/** As its label writes it: nothing converts it. */
	size: string | null;
	/** Deadstock with tags: never worn, the shop label still on. */
	hasTags: boolean;
	/** From 1 to 10. */
	condition: number | null;
	status: ItemStatus | null;
	/** In dollars. */
	pricePaid: number | null;
	note: string | null;
	photos: Photo[];
};
