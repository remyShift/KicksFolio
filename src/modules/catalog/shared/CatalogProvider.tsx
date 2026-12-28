import { createContext, type ReactNode, useContext } from 'react';

import type { ReferenceSearch } from '../domain/reference-search';

const CatalogContext = createContext<ReferenceSearch | null>(null);

type CatalogProviderProps = { children: ReactNode; search: ReferenceSearch };

/** Gives the context its adapter. */
export function CatalogProvider({ children, search }: CatalogProviderProps) {
	return <CatalogContext value={search}>{children}</CatalogContext>;
}

export function useReferenceSearch(): ReferenceSearch {
	const search = useContext(CatalogContext);
	if (!search) throw new Error('CatalogProvider is missing');
	return search;
}
