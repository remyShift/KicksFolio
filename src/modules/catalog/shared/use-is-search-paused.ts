import { useQuery } from '@tanstack/react-query';

import { useReferenceSearch } from './CatalogProvider';

/** False until the answer, or when nobody can tell: a search then says it by itself. */
export function useIsSearchPaused(): boolean {
	const search = useReferenceSearch();
	const { data = false } = useQuery({
		queryKey: ['search pause'],
		queryFn: () => search.isPaused(),
		// Never the answer of another day.
		gcTime: 0,
	});
	return data;
}
