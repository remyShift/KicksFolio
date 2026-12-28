import type { SharedCollection, ShareFilters } from './shared-collection';

export type SharedCollections = {
	/** Gives the address of a new link. */
	share(accountId: string, filters: ShareFilters): Promise<string>;
	/** Null when the link is unknown or no longer active. */
	open(token: string): Promise<SharedCollection | null>;
};
