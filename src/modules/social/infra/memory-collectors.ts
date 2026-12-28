import type { Collector, VisitedItem } from '../domain/collector';
import type { Collectors } from '../domain/collectors';
import { GLIMPSE_SIZE } from '../domain/feed';

const mostRecentFirst = (items: VisitedItem[]) =>
	[...items].sort((a, b) => Date.parse(b.addedAt) - Date.parse(a.addedAt));

const PAGE_SIZE = 20;

/** `items` holds what the collectors own, by collector. */
export function createMemoryCollectors(
	collectors: Collector[] = [],
	items: Record<string, VisitedItem[]> = {}
): Collectors {
	let follows: { by: string; to: string }[] = [];

	const read = (collector: Collector, accountId: string): Collector => ({
		...collector,
		followers: follows.filter(({ to }) => to === collector.id).length,
		following: follows.filter(({ by }) => by === collector.id).length,
		isFollowed: follows.some(
			({ by, to }) => by === accountId && to === collector.id
		),
	});

	return {
		async search(accountId, text, page) {
			const found = collectors
				.filter(
					({ id, username }) =>
						id !== accountId &&
						username.toLowerCase().includes(text.toLowerCase())
				)
				.sort((a, b) => a.username.localeCompare(b.username));
			const end = (page + 1) * PAGE_SIZE;
			return {
				collectors: found
					.slice(page * PAGE_SIZE, end)
					.map((collector) => read(collector, accountId)),
				hasMore: found.length > end,
			};
		},
		async find(accountId, collectorId) {
			const collector = collectors.find(({ id }) => id === collectorId);
			return collector ? read(collector, accountId) : null;
		},
		async itemsOf(collectorId) {
			return mostRecentFirst(items[collectorId] ?? []);
		},
		async followedBy(accountId) {
			return collectors
				.filter((collector) => read(collector, accountId).isFollowed)
				.map(({ id, username, pictureUrl }) => {
					const owned = mostRecentFirst(items[id] ?? []);
					return {
						id,
						username,
						pictureUrl,
						itemCount: owned.length,
						latestItemAt: owned[0]?.addedAt ?? null,
						latestPictureUrls: owned
							.slice(0, GLIMPSE_SIZE)
							.map(
								({ details, photos }) =>
									details.reference.imageUrl ??
									photos[0]?.url ??
									null
							),
					};
				});
		},
		async follow(by, to) {
			follows.push({ by, to });
		},
		async unfollow(by, to) {
			follows = follows.filter(
				(follow) => follow.by !== by || follow.to !== to
			);
		},
	};
}
