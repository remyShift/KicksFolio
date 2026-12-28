import type { ReactElement, ReactNode } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react-native';

import type { ItemRepository } from '../domain/item-repository';
import type { WishRepository } from '../domain/wish-repository';
import { CollectionProvider } from './CollectionProvider';

export const ACCOUNT_ID = 'me';

const NO_ITEMS: ItemRepository = {
	ownedBy: async () => [],
	remove: async () => {},
};

const NO_WISHES: WishRepository = {
	list: async () => [],
	add: async () => {},
	remove: async () => {},
};

type Adapters = { items?: ItemRepository; wishes?: WishRepository };

/** For tests: the given adapters and a fresh cache, as the `wrapper` of `render` or `renderHook`. */
export function collectionWrapper({
	items = NO_ITEMS,
	wishes = NO_WISHES,
}: Adapters = {}) {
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
				>
					{children}
				</CollectionProvider>
			</QueryClientProvider>
		);
	};
}

export function renderInCollection(ui: ReactElement, adapters?: Adapters) {
	return render(ui, { wrapper: collectionWrapper(adapters) });
}
