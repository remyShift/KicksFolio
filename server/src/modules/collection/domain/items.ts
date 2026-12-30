import type { Item } from '@/modules/collection/domain/item';

/** What someone says of their piece. Its reference is in the catalogue, its photos were sent before. */
export type SavedItem = Pick<
	Item,
	'condition' | 'status' | 'pricePaid' | 'estimatedValue'
> & {
	/** Left as it is when missing. */
	note?: Item['note'];
	details: Omit<Item['details'], 'reference'> & {
		referenceId: string;
		/** When its owner corrects the name that the catalogue gives. */
		modelName?: string;
	};
};

/** The pieces that each account owns. */
export type Items = {
	/** Most recent first. */
	list(ownerId: string): Promise<Item[]>;
	find(ownerId: string, itemId: string): Promise<Item | null>;
	/**
	 * Refuses the item of someone else. Until the end of the transaction, nobody else can
	 * claim it.
	 */
	claim(ownerId: string, itemId: string): Promise<void>;
	/** Adds the item, or replaces the one that has this id. Refuses an unknown reference. */
	save(ownerId: string, itemId: string, item: SavedItem): Promise<void>;
	/** Gives the paths of the photos that went with it. Fine when it is already gone. */
	remove(ownerId: string, itemId: string): Promise<string[]>;
};
