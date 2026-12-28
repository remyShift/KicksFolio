import type { ReactElement } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react-native';

import type { WishRepository } from '../domain/wish-repository';
import { CollectionProvider } from './CollectionProvider';

export const ACCOUNT_ID = 'me';

/** For tests: renders with the given adapter and a fresh cache. */
export function renderInCollection(ui: ReactElement, wishes: WishRepository) {
	const queryClient = new QueryClient({
		defaultOptions: {
			queries: { retry: false, gcTime: Infinity },
			mutations: { gcTime: Infinity },
		},
	});

	return render(
		<QueryClientProvider client={queryClient}>
			<CollectionProvider accountId={ACCOUNT_ID} wishes={wishes}>
				{ui}
			</CollectionProvider>
		</QueryClientProvider>
	);
}
