import { isSameModel } from '@/modules/catalog';

import type { Item } from '../domain/item';
import type { ItemRepository } from '../domain/item-repository';
import type { NewReference } from '../domain/new-item';

export function createMemoryItems(initialItems: Item[]): ItemRepository {
	let items = initialItems;
	let added = 0;

	function findReference({ sku, brand, gender, model }: NewReference) {
		const references = items.map((item) => item.details.reference);
		return (
			references.find((reference) => sku && reference.sku === sku) ??
			references.find(
				(reference) =>
					reference.brand?.id === brand?.id &&
					reference.gender === gender &&
					isSameModel(reference.model, model)
			)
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
				photos: photos.map((url, index) => ({
					id: `photo-${index}`,
					url,
				})),
				details: {
					...details,
					reference: findReference(details.reference) ?? {
						id: `added-reference-${added}`,
						...details.reference,
					},
				},
			};
			items = [...items, item];
			return item;
		},
		async remove(accountId, itemId) {
			items = items.filter(
				(item) => item.ownerId !== accountId || item.id !== itemId
			);
		},
	};
}
