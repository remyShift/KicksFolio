import type { SizeUnit } from '@/kernel/shoe-size';
import type { Reference } from '@/modules/catalog/domain/reference';

export const ITEM_STATUSES = ['rocking', 'selling', 'stocking'] as const;

/** What the owner writes for themselves. The server refuses more. */
export const MAX_NOTE_LENGTH = 2000;

export type ItemStatus = (typeof ITEM_STATUSES)[number];

export type Photo = {
	id: string;
	url: string;
};

/** What only a sneaker has. Clothes will bring their own details. */
export type SneakerDetails = {
	reference: Reference;
	size: Record<SizeUnit, number>;
	hasOriginalBox: boolean;
	isDeadstock: boolean;
};

/** One piece I own. */
export type Item = {
	id: string;
	ownerId: string;
	addedAt: string;
	/** From 1 to 10. */
	condition: number;
	status: ItemStatus;
	/** The ones I took. The picture of the reference is not among them. */
	photos: Photo[];
	/** In dollars, like the estimated value. */
	pricePaid: number | null;
	estimatedValue: number | null;
	/** What only its owner reads. */
	note: string | null;
	details: SneakerDetails;
};

/** Every picture to show, the one of the reference first. */
export function pictureUrls({ details, photos }: Item): string[] {
	const { imageUrl } = details.reference;
	const mine = photos.map((photo) => photo.url);
	return imageUrl ? [imageUrl, ...mine] : mine;
}

export function totalValue(items: Item[]): number {
	return items.reduce((sum, item) => sum + (item.estimatedValue ?? 0), 0);
}
