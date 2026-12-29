import type { LinkLifetime } from './link-lifetime';
import type { SharedCollection, ShareFilters } from './shared-collection';

export type SharedCollections = {
	/** Gives the address of a new link. */
	share(
		accountId: string,
		filters: ShareFilters,
		lifetime: LinkLifetime
	): Promise<string>;
	/** Null when the link is unknown or has expired. */
	open(token: string): Promise<SharedCollection | null>;
};
