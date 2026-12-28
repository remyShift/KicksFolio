/** The entries before and after one, in a list that loops. Null when it is not there. */
export function neighboursOf<T>(
	entries: T[],
	isCurrent: (entry: T) => boolean
) {
	const index = entries.findIndex(isCurrent);
	if (index === -1) return null;

	return {
		previous: entries[(index || entries.length) - 1],
		next: entries[(index + 1) % entries.length],
	};
}
