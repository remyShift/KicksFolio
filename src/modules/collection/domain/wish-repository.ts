import type { Wish } from './wish';

export type WishRepository = {
	/** Most recent first. */
	list(accountId: string): Promise<Wish[]>;
	/** Does nothing when the reference is already wished. */
	add(accountId: string, referenceId: string): Promise<void>;
	/** Does nothing when the reference is not wished. */
	remove(accountId: string, referenceId: string): Promise<void>;
};
