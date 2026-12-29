import type { Item } from '@/modules/collection/domain/item';

import { BusinessError } from '../../../../kernel/business-error';
import { type Files, forgetFiles } from '../../../../kernel/files';
import {
	type DescribedReference,
	findOrCreateReference,
	type References,
} from '../../../catalog';
import type { Items, SavedItem } from '../../domain/items';
import type { Photos } from '../../domain/photos';

export type ItemToSave = Omit<SavedItem, 'details'> & {
	/** The ids of photos already sent, in order. */
	photos: string[];
	details: Omit<SavedItem['details'], 'referenceId' | 'modelName'> & {
		/**
		 * One of the catalogue, with the name its owner gives it, or a description to find or
		 * create it.
		 */
		reference: { id: string; model?: string } | DescribedReference;
	};
};

type Stores = { items: Items; photos: Photos; references: References };

type Ports = {
	/** Keeps everything that the work saves, or nothing when it fails. */
	together: <Result>(
		work: (stores: Stores) => Promise<Result>
	) => Promise<Result>;
	files: Pick<Files, 'remove'>;
	/** Never fails: the item is already saved. */
	tellFollowers: (ownerId: string) => Promise<void>;
};

/** Adds an item, or changes the one that `itemId` names. Everything is saved, or nothing. */
export function saveItem({ together, files, tellFollowers }: Ports) {
	return async (
		{ ownerId, itemId }: { ownerId: string; itemId?: string },
		{ photos: photoIds, details, ...piece }: ItemToSave
	): Promise<Item> => {
		const { item, lost } = await together(
			async ({ items, photos, references }) => {
				// Before anything else, so that nothing is done for an item of someone else.
				if (itemId) await items.claim(ownerId, itemId);

				const { reference, ...sneaker } = details;
				const modelName =
					'id' in reference ? reference.model : undefined;
				const referenceId =
					'id' in reference
						? reference.id
						: await findOrCreateReference(
								references,
								ownerId,
								reference
							);

				const id = itemId ?? crypto.randomUUID();
				await items.save(ownerId, id, {
					...piece,
					details: { ...sneaker, referenceId, modelName },
				});
				const lostPaths = await setPhotos(
					photos,
					{ ownerId, itemId: id },
					photoIds
				);
				const saved = await items.find(ownerId, id);
				return { item: saved!, lost: lostPaths };
			}
		);
		// Only now: a file cannot come back if the rest is undone.
		await forgetFiles(files, lost);
		if (!itemId) await tellFollowers(ownerId);
		return item;
	};
}

/** Gives the item exactly these photos, and the paths of the ones it lost. */
async function setPhotos(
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
