import type { Collector } from './collector';

export type CollectorPage = {
	collectors: Collector[];
	hasMore: boolean;
};

const SHORTEST_SEARCH = 2;

/** What to search for, or null when too little is typed. */
export function toSearch(typed: string): string | null {
	const text = typed.trim();
	return text.length < SHORTEST_SEARCH ? null : text;
}
