import { createContext, type ReactNode, useContext } from 'react';

import type { Collectors } from '../domain/collectors';

type SocialDependencies = {
	/** Null when nobody is signed in. */
	accountId: string | null;
	collectors: Collectors;
};

const SocialContext = createContext<SocialDependencies | null>(null);

/** Gives the context the account it works for and its adapter. */
export function SocialProvider({
	children,
	accountId,
	collectors,
}: SocialDependencies & { children: ReactNode }) {
	return (
		<SocialContext value={{ accountId, collectors }}>
			{children}
		</SocialContext>
	);
}

export function useSocialDependencies(): SocialDependencies {
	const dependencies = useContext(SocialContext);
	if (!dependencies) throw new Error('SocialProvider is missing');
	return dependencies;
}
