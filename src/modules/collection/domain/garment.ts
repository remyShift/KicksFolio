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
	'2XS': 'XXS',
	'3XS': 'XXXS',
	'2XL': 'XXL',
	'3XL': 'XXXL',
	XXXXL: '4XL',
};

const LABEL_SIZES = [
	new RegExp(`^${LETTERS}(/${LETTERS})?$`),
	/^\d{1,3}(\/\d{1,3})?$/,
	/^ONE SIZE$/,
	// Of a cap.
	/^\d ([1357]\/8|[13]\/4|1\/2)$/,
	// The waist of trousers, and their length when the label has it.
	/^W\d{2}( L\d{2})?$/,
];

/** Null when no label has it. */
export function toLabelSize(typed: string): string | null {
	const size = typed
		.trim()
		.toUpperCase()
		.replace(/^(W\d{2})[ /]*(L\d{2})$/, '$1 $2')
		.split('/')
		.map((side) => side.trim())
		.map((side) => SAME_SIZES[side] ?? side)
		.join('/');
	return LABEL_SIZES.some((form) => form.test(size)) ? size : null;
}

/** Verified when it is one that the catalogue knows. */
export type GarmentBrand = { name: string; isVerified: boolean };

/** One piece of clothing I own. */
export type Garment = {
	id: string;
	addedAt: string;
	type: GarmentType;
	color: GarmentColor;
	name: string | null;
	/** Null when its owner says nothing of it. */
	brand: GarmentBrand | null;
	/** Its owner says that it has no brand. */
	isUnbranded: boolean;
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
