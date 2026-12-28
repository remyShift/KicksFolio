import { createContext, type ReactNode, useContext } from 'react';

import type { SharedCollections } from '../domain/shared-collections';

type SharingDependencies = {
	/** Null when nobody is signed in. */
	accountId: string | null;
	sharedCollections: SharedCollections;
};

const SharingContext = createContext<SharingDependencies | null>(null);

/** Gives the context the account it works for and its adapter. */
export function SharingProvider({
	children,
	accountId,
	sharedCollections,
}: SharingDependencies & { children: ReactNode }) {
	return (
		<SharingContext value={{ accountId, sharedCollections }}>
			{children}
		</SharingContext>
	);
}

export function useSharingDependencies(): SharingDependencies {
	const dependencies = useContext(SharingContext);
	if (!dependencies) throw new Error('SharingProvider is missing');
	return dependencies;
}
