import { BusinessError } from '../../../kernel/business-error';

export type StoredPhoto = { id: string; path: string };

/** Days given to an item to take a photo that was sent. */
export const DAYS_TO_USE_A_PHOTO = 1;

/** A photo is sent first, then given to an item. */
export type Photos = {
	add(ownerId: string, photo: StoredPhoto): Promise<void>;
	/** Takes its photos off the item, and gives them. */
	detachAll(itemId: string): Promise<StoredPhoto[]>;
	/**
	 * Gives these photos to the item, in this order. Leaves those of someone else and of
	 * another item, and says how many it gave.
	 */
	attach(ownerId: string, itemId: string, ids: string[]): Promise<number>;
	remove(ids: string[]): Promise<void>;
	/** With and without an item. */
	pathsOf(ownerId: string): Promise<string[]>;
	/** Removes the photos without an item, sent longer ago than this. Gives their paths. */
	removeUnused(ownerId: string, days: number): Promise<string[]>;
};

/** Gives the item exactly these photos, and the paths of the ones it lost. */
export async function setPhotos(
	photos: Photos,
	{ ownerId, itemId }: { ownerId: string; itemId: string },
	ids: string[]
) {
	const previous = await photos.detachAll(itemId);
	const attached = await photos.attach(ownerId, itemId, ids);
	if (attached !== ids.length) {
		throw new BusinessError('invalid', 'Unknown photo.');
	}
	const lost = previous.filter(({ id }) => !ids.includes(id));
	await photos.remove(lost.map(({ id }) => id));
	return lost.map(({ path }) => path);
}
