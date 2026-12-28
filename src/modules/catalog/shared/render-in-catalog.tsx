import type { ReactElement } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react-native';

import type { ReferenceSearch } from '../domain/reference-search';
import { CatalogProvider } from './CatalogProvider';

/** For tests: renders with the given adapter. */
export function renderInCatalog(ui: ReactElement, search: ReferenceSearch) {
	// No timer left behind when the test ends.
	const queryClient = new QueryClient({
		defaultOptions: { mutations: { gcTime: Infinity } },
	});

	return render(
		<QueryClientProvider client={queryClient}>
			<CatalogProvider search={search}>{ui}</CatalogProvider>
		</QueryClientProvider>
	);
}
