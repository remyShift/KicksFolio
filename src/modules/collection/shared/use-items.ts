import { useQuery, useQueryClient } from '@tanstack/react-query';

import { useCollectionDependencies } from './CollectionProvider';

const itemsKey = (accountId: string | null) => ['items', accountId];

/** The items of the signed-in account. The only copy the app keeps. */
export function useItems() {
	const { accountId, items } = useCollectionDependencies();

	return useQuery({
		queryKey: itemsKey(accountId),
		queryFn: () => (accountId ? items.ownedBy(accountId) : []),
		enabled: accountId !== null,
	});
}

/** For the code that still writes items without going through the context. */
export function useRefreshItems() {
	const { accountId } = useCollectionDependencies();
	const queryClient = useQueryClient();

	return () =>
		queryClient.invalidateQueries({ queryKey: itemsKey(accountId) });
}
