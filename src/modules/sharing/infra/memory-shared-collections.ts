import { expiryOf, hasExpired } from '../domain/link-lifetime';
import {
	keepShared,
	type SharedCollection,
	type ShareFilters,
} from '../domain/shared-collection';
import type { SharedCollections } from '../domain/shared-collections';

const ADDRESS = 'https://share.test/?token=';

/** `collections` holds everything the accounts own, by account. */
export function createMemorySharedCollections(
	collections: Record<string, SharedCollection> = {},
	now = () => new Date()
): SharedCollections {
	const links: {
		accountId: string;
		filters: ShareFilters;
		expiresAt: Date | null;
	}[] = [];

	return {
		async share(accountId, filters, lifetime) {
			const index =
				links.push({
					accountId,
					filters,
					expiresAt: expiryOf(lifetime, now()),
				}) - 1;
			return `${ADDRESS}${index}`;
		},
		async open(token) {
			const link = links[Number(token)];
			if (!link || hasExpired(link.expiresAt, now())) return null;
			const collection = collections[link.accountId];
			if (!collection) return null;

			return {
				...collection,
				items: keepShared(collection.items, link.filters),
			};
		},
	};
}
