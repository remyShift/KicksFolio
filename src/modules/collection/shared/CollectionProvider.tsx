import { createContext, type ReactNode, useContext } from 'react';

import type { ItemRepository } from '../domain/item-repository';
import type { WishRepository } from '../domain/wish-repository';

type CollectionDependencies = {
	/** Null when nobody is signed in. */
	accountId: string | null;
	items: ItemRepository;
	wishes: WishRepository;
};

const CollectionContext = createContext<CollectionDependencies | null>(null);

/** Gives the context the account it works for and its adapters. */
export function CollectionProvider({
	children,
	accountId,
	items,
	wishes,
}: CollectionDependencies & { children: ReactNode }) {
	return (
		<CollectionContext value={{ accountId, items, wishes }}>
			{children}
		</CollectionContext>
	);
}

export function useCollectionDependencies(): CollectionDependencies {
	const dependencies = useContext(CollectionContext);
	if (!dependencies) throw new Error('CollectionProvider is missing');
	return dependencies;
}
