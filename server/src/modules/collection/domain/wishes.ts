import type { Wish } from '@/modules/collection/domain/wish';

/** The references that each account would like to own. */
export type Wishes = {
	/** Most recent first. */
	list(accountId: string): Promise<Wish[]>;
	/** Does nothing when it is already wished. Refuses a reference that does not exist. */
	add(accountId: string, referenceId: string): Promise<void>;
	/** Does nothing when it is not wished. */
	remove(accountId: string, referenceId: string): Promise<void>;
};
