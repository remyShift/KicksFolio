import {
	keepShared,
	type SharedCollection,
	type ShareFilters,
} from '../domain/shared-collection';
import type { SharedCollections } from '../domain/shared-collections';

const ADDRESS = 'https://share.test/';

/** `collections` holds everything the accounts own, by account. */
export function createMemorySharedCollections(
	collections: Record<string, SharedCollection> = {}
): SharedCollections {
	const links: { accountId: string; filters: ShareFilters }[] = [];

	return {
		async share(accountId, filters) {
			const index = links.push({ accountId, filters }) - 1;
			return `${ADDRESS}${index}`;
		},
		async open(token) {
			const link = links[Number(token.replace(ADDRESS, ''))];
			const collection = link && collections[link.accountId];
			if (!collection) return null;

			return {
				...collection,
				items: keepShared(collection.items, link.filters),
			};
		},
	};
}
