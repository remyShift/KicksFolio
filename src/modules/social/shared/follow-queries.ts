import {
	keepPreviousData,
	skipToken,
	useInfiniteQuery,
	useQuery,
	useQueryClient,
} from '@tanstack/react-query';

import { useSocialDependencies } from './SocialProvider';

/** Everything that a follow changes sits under this key. */
const followsKey = (accountId: string | null) => ['follows', accountId];

/** To call after a follow, so that every screen shows it. */
export function useRefreshFollows() {
	const { accountId } = useSocialDependencies();
	const queryClient = useQueryClient();

	return () =>
		queryClient.invalidateQueries({ queryKey: followsKey(accountId) });
}

/** A profile, mine included. Null as an id reads nothing. */
export function useCollector(collectorId: string | null) {
	const { accountId, collectors } = useSocialDependencies();

	return useQuery({
		queryKey: [...followsKey(accountId), 'collector', collectorId],
		queryFn:
			accountId && collectorId
				? () => collectors.find(accountId, collectorId)
				: skipToken,
		// A visited profile does not stay on the phone, mine does.
		gcTime: collectorId === accountId ? Infinity : 0,
	});
}

/** The collectors I follow, in the order of the backend. */
export function useFollowed() {
	const { accountId, collectors } = useSocialDependencies();

	return useQuery({
		queryKey: [...followsKey(accountId), 'followed'],
		queryFn: accountId ? () => collectors.followedBy(accountId) : skipToken,
	});
}

/** The collectors whose name holds this text, page by page. Null searches nothing. */
export function useSearchedCollectors(text: string | null) {
	const { accountId, collectors } = useSocialDependencies();

	return useInfiniteQuery({
		queryKey: [...followsKey(accountId), 'search', text],
		queryFn:
			accountId && text
				? ({ pageParam }) =>
						collectors.search(accountId, text, pageParam)
				: skipToken,
		initialPageParam: 0,
		getNextPageParam: (lastPage, pages) =>
			lastPage.hasMore ? pages.length : undefined,
		// The last results stay until the next ones come.
		placeholderData: keepPreviousData,
		gcTime: 0,
	});
}
