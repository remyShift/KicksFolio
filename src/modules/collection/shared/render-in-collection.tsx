import type { ReactElement, ReactNode } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react-native';

import type { Item } from '../domain/item';
import type { ItemRepository } from '../domain/item-repository';
import type { WishRepository } from '../domain/wish-repository';
import { CollectionProvider } from './CollectionProvider';

export const ACCOUNT_ID = 'me';

const NO_ITEMS: ItemRepository = {
	ownedBy: async () => [],
	add: () => Promise.reject(new Error('This test gives no items')),
	save: () => Promise.reject(new Error('This test gives no items')),
	remove: async () => {},
};

const NO_WISHES: WishRepository = {
	list: async () => [],
	add: async () => {},
	remove: async () => {},
};

type Dependencies = {
	items?: ItemRepository;
	wishes?: WishRepository;
	onItemAdded?: (item: Item) => void;
	onItemsChanged?: () => void;
};

/** For tests: the given adapters and a fresh cache, as the `wrapper` of `render` or `renderHook`. */
export function collectionWrapper({
	items = NO_ITEMS,
	wishes = NO_WISHES,
	onItemAdded = () => {},
	onItemsChanged = () => {},
}: Dependencies = {}) {
	const queryClient = new QueryClient({
		defaultOptions: {
			queries: { retry: false, gcTime: Infinity },
			mutations: { gcTime: Infinity },
		},
	});

	return function Wrapper({ children }: { children: ReactNode }) {
		return (
			<QueryClientProvider client={queryClient}>
				<CollectionProvider
					accountId={ACCOUNT_ID}
					items={items}
					wishes={wishes}
					onItemAdded={onItemAdded}
					onItemsChanged={onItemsChanged}
				>
					{children}
				</CollectionProvider>
			</QueryClientProvider>
		);
	};
}

export function renderInCollection(
	ui: ReactElement,
	dependencies?: Dependencies
) {
	return render(ui, { wrapper: collectionWrapper(dependencies) });
}
