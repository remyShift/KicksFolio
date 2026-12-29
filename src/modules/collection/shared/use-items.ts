import { useQuery, useQueryClient } from '@tanstack/react-query';

import type { Item } from '../domain/item';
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

/** To call after a write, so that every screen shows it. `saved` shows even if reading fails. */
export function useRefreshItems() {
	const { accountId, onItemsChanged } = useCollectionDependencies();
	const queryClient = useQueryClient();

	return async (saved?: Item) => {
		const queryKey = itemsKey(accountId);
		if (saved) {
			queryClient.setQueryData<Item[]>(queryKey, (known) =>
				known?.map((item) => (item.id === saved.id ? saved : item))
			);
		}
		await queryClient.invalidateQueries({ queryKey });
		onItemsChanged();
	};
}
