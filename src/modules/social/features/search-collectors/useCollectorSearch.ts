import { useEffect, useState } from 'react';

import { toSearch } from '../../domain/collector-search';
import { useSearchedCollectors } from '../../shared/follow-queries';

const TYPING_PAUSE_MS = 500;

/** Searches once the typing pauses. */
export function useCollectorSearch() {
	const [typed, setTyped] = useState('');
	const [paused, setPaused] = useState('');
	const search = toSearch(typed);
	const { data, isFetching, isError, hasNextPage, fetchNextPage, refetch } =
		useSearchedCollectors(search && toSearch(paused));

	useEffect(() => {
		const pause = setTimeout(() => setPaused(typed), TYPING_PAUSE_MS);
		return () => clearTimeout(pause);
	}, [typed]);

	return {
		typed,
		type: setTyped,
		searchNow: () => setPaused(typed),
		/** Undefined until an answer comes. */
		collectors: search
			? data?.pages.flatMap((page) => page.collectors)
			: undefined,
		isSearching: search !== null && (isFetching || paused !== typed),
		hasFailed: isError,
		loadMore: () => {
			if (hasNextPage && !isFetching) fetchNextPage();
		},
		refresh: refetch,
	};
}
