import type { ChangedItem } from './changed-item';
import type { Item } from './item';
import type { NewItem } from './new-item';

export type ItemRepository = {
	/** Most recent first. */
	ownedBy(accountId: string): Promise<Item[]>;
	/** Adds nothing when a photo cannot be saved. */
	add(accountId: string, item: NewItem): Promise<Item>;
	/** Changes nothing when a photo cannot be saved, or when the item is not theirs. */
	save(accountId: string, item: ChangedItem): Promise<Item>;
	/** Removes the item and its photos. Fine when it is already gone. */
	remove(accountId: string, itemId: string): Promise<void>;
};
