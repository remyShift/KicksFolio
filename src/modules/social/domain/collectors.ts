import type { Collector, VisitedItem } from './collector';
import type { CollectorPage } from './collector-search';
import type { FollowedCollector } from './feed';

export type Collectors = {
	/** By username, without me. The first page is 0. */
	search(
		accountId: string,
		text: string,
		page: number
	): Promise<CollectorPage>;
	/** Null when nobody has this id. */
	find(accountId: string, collectorId: string): Promise<Collector | null>;
	/** Most recent first. */
	itemsOf(collectorId: string): Promise<VisitedItem[]>;
	followedBy(accountId: string): Promise<FollowedCollector[]>;
	follow(accountId: string, collectorId: string): Promise<void>;
	unfollow(accountId: string, collectorId: string): Promise<void>;
};
