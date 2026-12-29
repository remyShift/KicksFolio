import type { ReactNode } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { SafeArea } from '@/__tests__/support/SafeArea';

import type { SharedCollections } from '../domain/shared-collections';
import { SharingProvider } from './SharingProvider';

export const ACCOUNT_ID = 'me';

/** For tests: the given adapter and a fresh cache, as the `wrapper` of `render` or `renderHook`. */
export function sharingWrapper(sharedCollections: SharedCollections) {
	const queryClient = new QueryClient({
		defaultOptions: {
			queries: { retry: false, gcTime: Infinity },
			mutations: { gcTime: Infinity },
		},
	});

	return function Wrapper({ children }: { children: ReactNode }) {
		return (
			<SafeArea>
				<QueryClientProvider client={queryClient}>
					<SharingProvider
						accountId={ACCOUNT_ID}
						sharedCollections={sharedCollections}
					>
						{children}
					</SharingProvider>
				</QueryClientProvider>
			</SafeArea>
		);
	};
}
