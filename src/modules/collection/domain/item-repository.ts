import type { Item } from './item';
import type { NewItem } from './new-item';

export type ItemRepository = {
	/** Most recent first. */
	ownedBy(accountId: string): Promise<Item[]>;
	/** Adds nothing when a photo cannot be saved. */
	add(accountId: string, item: NewItem): Promise<Item>;
	/** Removes the item and its photos. Fine when it is already gone. */
	remove(accountId: string, itemId: string): Promise<void>;
};
