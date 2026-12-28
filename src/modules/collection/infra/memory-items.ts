import type { Item } from '../domain/item';
import type { ItemRepository } from '../domain/item-repository';

export function createMemoryItems(items: Item[]): ItemRepository {
	return {
		async ownedBy(accountId) {
			return items
				.filter((item) => item.ownerId === accountId)
				.sort((a, b) => b.addedAt.localeCompare(a.addedAt));
		},
	};
}
