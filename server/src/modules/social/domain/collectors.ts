import type { Collector } from '@/modules/social/domain/collector';
import type { CollectorPage } from '@/modules/social/domain/collector-search';
import type { FollowedCollector } from '@/modules/social/domain/feed';

/** The profiles, as the account that looks at them sees them. */
export type Collectors = {
	/** By part of a username, without this account. The first page is 0. */
	search(
		accountId: string,
		wanted: { text: string; page: number }
	): Promise<CollectorPage>;
	find(accountId: string, collectorId: string): Promise<Collector | null>;
	/** By username, each with a glimpse of their latest items: a collection can be long. */
	followedBy(accountId: string): Promise<FollowedCollector[]>;
};
