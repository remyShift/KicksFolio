import type { Item } from '@/modules/collection/domain/item';

/** What others see of an item. Names each field: a new one stays private until it is added here. */
export function toPublicItem(item: Item) {
	const { id, condition, status, photos, estimatedValue, details } = item;
	return { id, condition, status, photos, estimatedValue, details };
}
