import { createContext, type ReactNode, useContext } from 'react';

import type { Accounts } from '../domain/accounts';
import type { Profiles } from '../domain/profiles';
import type { Sessions } from '../domain/sessions';
import { useFollowedAccount } from './followed-account';

type Adapters = {
	accounts: Accounts;
	sessions: Sessions;
	profiles: Profiles;
};

type AccountDependencies = Adapters & {
	/** Null for nobody, undefined until it is known. */
	accountId: string | null | undefined;
};

const AccountContext = createContext<AccountDependencies | null>(null);

/** Gives the context its adapters, and follows who is signed in. */
export function AccountProvider({
	accounts,
	sessions,
	profiles,
	children,
}: Adapters & { children: ReactNode }) {
	const accountId = useFollowedAccount(sessions);

	return (
		<AccountContext value={{ accounts, sessions, profiles, accountId }}>
			{children}
		</AccountContext>
	);
}

export function useAccountDependencies(): AccountDependencies {
	const dependencies = useContext(AccountContext);
	if (!dependencies) throw new Error('AccountProvider is missing');
	return dependencies;
}

export const useAccounts = () => useAccountDependencies().accounts;

export function useEndSession() {
	const { sessions } = useAccountDependencies();
	return () => sessions.signOut();
}
