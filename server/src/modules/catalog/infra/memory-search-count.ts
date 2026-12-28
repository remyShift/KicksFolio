import type { SearchCount } from '../domain/search-quota';

/** For tests. Starts from the searches of past days. */
export function createMemorySearchCount(
	past: { daysAgo: number; searches: number }[] = []
): SearchCount {
	const all = [...past];

	return {
		overLast: async (days) =>
			all
				.filter(({ daysAgo }) => daysAgo < days)
				.reduce((total, { searches }) => total + searches, 0),
		async add() {
			all.push({ daysAgo: 0, searches: 1 });
		},
	};
}
