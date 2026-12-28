import type { Item } from './item';

export type ItemRepository = {
	/** Most recent first. */
	ownedBy(accountId: string): Promise<Item[]>;
	/** Removes the item and its photos. Fine when it is already gone. */
	remove(accountId: string, itemId: string): Promise<void>;
};
