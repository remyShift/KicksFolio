import { skipToken, useQuery, useQueryClient } from '@tanstack/react-query';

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

/** Someone else's profile. Null as an id reads nothing. */
export function useCollector(collectorId: string | null) {
	const { accountId, collectors } = useSocialDependencies();

	return useQuery({
		queryKey: [...followsKey(accountId), 'collector', collectorId],
		queryFn:
			accountId && collectorId
				? () => collectors.find(accountId, collectorId)
				: skipToken,
		// A visited profile does not stay on the phone.
		gcTime: 0,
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
