import type { Item } from '../domain/item';
import type { ItemRepository } from '../domain/item-repository';

export function createMemoryItems(initialItems: Item[]): ItemRepository {
	let items = initialItems;

	return {
		async ownedBy(accountId) {
			return items
				.filter((item) => item.ownerId === accountId)
				.sort((a, b) => b.addedAt.localeCompare(a.addedAt));
		},
		async remove(accountId, itemId) {
			items = items.filter(
				(item) => item.ownerId !== accountId || item.id !== itemId
			);
		},
	};
}
