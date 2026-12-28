/** Someone I follow, and a glimpse of what they own. */
export type FollowedCollector = {
	id: string;
	username: string;
	pictureUrl: string | null;
	itemCount: number;
	/** Null when they own nothing. */
	latestItemAt: string | null;
	/** One for each of their latest items, null for an item without a picture. */
	latestPictureUrls: (string | null)[];
};

/** How many items the feed shows of each collector. */
export const GLIMPSE_SIZE = 4;

const timeOf = ({ latestItemAt }: FollowedCollector) =>
	latestItemAt ? Date.parse(latestItemAt) : -Infinity;

/** Whoever added an item last comes first. */
export function sortFeed(feed: FollowedCollector[]): FollowedCollector[] {
	return [...feed].sort((a, b) => {
		const [timeA, timeB] = [timeOf(a), timeOf(b)];
		return timeA === timeB ? 0 : timeB - timeA;
	});
}
