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

/** To call after a write, so that every screen shows it. */
export function useRefreshItems() {
	const { accountId, onItemsChanged } = useCollectionDependencies();
	const queryClient = useQueryClient();

	return async () => {
		await queryClient.invalidateQueries({ queryKey: itemsKey(accountId) });
		onItemsChanged();
	};
}
