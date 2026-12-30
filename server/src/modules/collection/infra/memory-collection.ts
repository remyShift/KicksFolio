import { BRANDS } from '@/modules/catalog/domain/brand';
import type { Reference } from '@/modules/catalog/domain/reference';
import type {
	Garment,
	GarmentBrand,
} from '@/modules/collection/domain/garment';
import type { Item } from '@/modules/collection/domain/item';

import { BusinessError } from '../../../kernel/business-error';
import type { Clothes, SavedGarment } from '../domain/clothes';
import type { Items } from '../domain/items';
import type { Photos, StoredPhoto } from '../domain/photos';

type Kept = StoredPhoto & {
	ownerId: string;
	itemId: string | null;
	position: number;
	hoursAgo: number;
};

const urlOf = (path: string) => `https://files.test/${path}`;

/** For tests. The items and the clothes show their photos, so all are together. */
export function createMemoryCollection({
	findReference = () => undefined,
}: { findReference?: (id: string) => Reference | undefined } = {}) {
	let all: Item[] = [];
	let wardrobe: (Garment & { ownerId: string })[] = [];
	let kept: Kept[] = [];

	const photosOf = (itemId: string) =>
		kept
			.filter((photo) => photo.itemId === itemId)
			.sort((a, b) => a.position - b.position);
	const shownPhotosOf = (itemId: string) =>
		photosOf(itemId).map(({ id, path }) => ({ id, url: urlOf(path) }));
	const withPhotos = (item: Item): Item => ({
		...item,
		photos: shownPhotosOf(item.id),
	});
	const findMine = (ownerId: string, itemId: string) =>
		all.find((item) => item.id === itemId && item.ownerId === ownerId);

	const items: Items = {
		list: async (ownerId) =>
			all.filter((item) => item.ownerId === ownerId).map(withPhotos),
		async find(ownerId, itemId) {
			const item = findMine(ownerId, itemId);
			return item ? withPhotos(item) : null;
		},
		async claim(ownerId, itemId) {
			if (!findMine(ownerId, itemId)) {
				throw new BusinessError('not_found', 'No such item.');
			}
		},
		async save(ownerId, itemId, { details, note, ...piece }) {
			const { referenceId, modelName, ...sneaker } = details;
			const reference = findReference(referenceId);
			if (!reference) {
				throw new BusinessError('invalid', 'Unknown reference.');
			}
			const previous = findMine(ownerId, itemId);
			const saved = {
				...piece,
				note: note === undefined ? (previous?.note ?? null) : note,
				details: {
					...sneaker,
					reference: {
						...reference,
						model: modelName ?? reference.model,
					},
				},
			};
			if (previous) {
				all = all.map((item) =>
					item.id === itemId ? { ...item, ...saved } : item
				);
				return;
			}
			const addedAt = new Date().toISOString();
			all.unshift({ id: itemId, ownerId, addedAt, photos: [], ...saved });
		},
		async remove(ownerId, itemId) {
			if (!findMine(ownerId, itemId)) return [];
			const paths = photosOf(itemId).map(({ path }) => path);
			all = all.filter((item) => item.id !== itemId);
			kept = kept.filter((photo) => photo.itemId !== itemId);
			return paths;
		},
	};

	const clothes: Clothes = {
		list: async (ownerId) =>
			wardrobe
				.filter((garment) => garment.ownerId === ownerId)
				.map(({ ownerId: _, ...garment }) => ({
					...garment,
					photos: shownPhotosOf(garment.id),
				})),
		async find(ownerId, garmentId) {
			const mine = await clothes.list(ownerId);
			return mine.find(({ id }) => id === garmentId) ?? null;
		},
		async claim(ownerId, garmentId) {
			if (!(await clothes.find(ownerId, garmentId))) {
				throw new BusinessError('not_found', 'No such garment.');
			}
		},
		async save(ownerId, garmentId, { brandId, unverifiedBrand, ...said }) {
			const brand = toGarmentBrand({ brandId, unverifiedBrand });
			const garment = { ...said, brand };
			if (await clothes.find(ownerId, garmentId)) {
				wardrobe = wardrobe.map((previous) =>
					previous.id === garmentId
						? { ...previous, ...garment }
						: previous
				);
				return;
			}
			const addedAt = new Date().toISOString();
			wardrobe.unshift({
				id: garmentId,
				ownerId,
				addedAt,
				photos: [],
				...garment,
			});
		},
	};

	const photos: Photos = {
		async add(ownerId, photo) {
			kept.push({
				...photo,
				ownerId,
				itemId: null,
				position: 0,
				hoursAgo: 0,
			});
		},
		async detachAll(itemId) {
			const taken = photosOf(itemId);
			for (const photo of taken) photo.itemId = null;
			return taken.map(({ id, path }) => ({ id, path }));
		},
		async attach(ownerId, itemId, ids) {
			const free = kept.filter(
				(photo) =>
					ids.includes(photo.id) &&
					photo.ownerId === ownerId &&
					photo.itemId === null
			);
			for (const photo of free) {
				photo.itemId = itemId;
				photo.position = ids.indexOf(photo.id);
			}
			return free.length;
		},
		async remove(ids) {
			kept = kept.filter(({ id }) => !ids.includes(id));
		},
		pathsOf: async (ownerId) =>
			kept
				.filter((photo) => photo.ownerId === ownerId)
				.map(({ path }) => path),
		async removeUnused(ownerId, days) {
			const unused = kept.filter(
				(photo) =>
					photo.ownerId === ownerId &&
					photo.itemId === null &&
					photo.hoursAgo > days * 24
			);
			kept = kept.filter((photo) => !unused.includes(photo));
			return unused.map(({ path }) => path);
		},
	};

	/** As if this photo had been sent that long ago. */
	async function age(photoId: string, hours: number) {
		for (const photo of kept) {
			if (photo.id === photoId) photo.hoursAgo = hours;
		}
	}

	return { items, clothes, photos, age, urlOf };
}

function toGarmentBrand({
	brandId,
	unverifiedBrand,
}: Pick<SavedGarment, 'brandId' | 'unverifiedBrand'>): GarmentBrand | null {
	const verified = BRANDS.find(({ id }) => id === brandId);
	if (verified) return { name: verified.name, isVerified: true };
	return unverifiedBrand
		? { name: unverifiedBrand, isVerified: false }
		: null;
}
