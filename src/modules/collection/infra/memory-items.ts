import {
	isSameModel,
	type Reference,
} from '@/modules/catalog/domain/reference';

import type { Item, Photo } from '../domain/item';
import type { ItemRepository } from '../domain/item-repository';
import type { NewReference } from '../domain/new-item';

export function createMemoryItems(initialItems: Item[]): ItemRepository {
	let items = initialItems;
	let added = 0;
	let photosSaved = 0;

	function savePhoto(photo: Photo | string): Photo {
		if (typeof photo !== 'string') return photo;
		photosSaved += 1;
		return { id: `photo-${photosSaved}`, url: photo };
	}

	function findOrCreateReference(wanted: NewReference): Reference {
		const { sku, brand, gender, model } = wanted;
		const references = items.map((item) => item.details.reference);
		return (
			references.find((reference) => sku && reference.sku === sku) ??
			references.find(
				(reference) =>
					reference.brand?.id === brand?.id &&
					reference.gender === gender &&
					isSameModel(reference.model, model)
			) ?? { id: `added-reference-${++added}`, ...wanted }
		);
	}

	return {
		async ownedBy(accountId) {
			return items
				.filter((item) => item.ownerId === accountId)
				.sort((a, b) => b.addedAt.localeCompare(a.addedAt));
		},
		async add(accountId, { photos, details, ...newItem }) {
			added += 1;
			const item: Item = {
				...newItem,
				id: `added-${added}`,
				ownerId: accountId,
				addedAt: new Date().toISOString(),
				photos: photos.map(savePhoto),
				details: {
					...details,
					reference: findOrCreateReference(details.reference),
				},
			};
			items = [...items, item];
			return item;
		},
		async save(accountId, { photos, details, ...changed }) {
			const { reference } = details;
			const isTheirs = items.some(
				({ id, ownerId }) => id === changed.id && ownerId === accountId
			);
			if (!isTheirs) throw new Error('This item is not theirs');

			const item: Item = {
				...changed,
				photos: photos.map(savePhoto),
				details: {
					...details,
					reference:
						'id' in reference
							? reference
							: findOrCreateReference(reference),
				},
			};
			items = items.map((other) => (other.id === item.id ? item : other));
			return item;
		},
		async remove(accountId, itemId) {
			items = items.filter(
				(item) => item.ownerId !== accountId || item.id !== itemId
			);
		},
	};
}
