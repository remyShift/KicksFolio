import type { Item } from './item';

export type ItemRepository = {
	/** Most recent first. */
	ownedBy(accountId: string): Promise<Item[]>;
};
