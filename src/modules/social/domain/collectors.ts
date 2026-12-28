import type { Collector, VisitedItem } from './collector';
import type { FollowedCollector } from './feed';

export type Collectors = {
	/** Null when nobody has this id. */
	find(accountId: string, collectorId: string): Promise<Collector | null>;
	/** Most recent first. */
	itemsOf(collectorId: string): Promise<VisitedItem[]>;
	followedBy(accountId: string): Promise<FollowedCollector[]>;
	follow(accountId: string, collectorId: string): Promise<void>;
	unfollow(accountId: string, collectorId: string): Promise<void>;
};
