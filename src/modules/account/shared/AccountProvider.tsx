import { createContext, type ReactNode, useContext } from 'react';

import type { Accounts } from '../domain/accounts';

const AccountContext = createContext<Accounts | null>(null);

/** Gives the context its adapter. */
export function AccountProvider({
	accounts,
	children,
}: {
	accounts: Accounts;
	children: ReactNode;
}) {
	return <AccountContext value={accounts}>{children}</AccountContext>;
}

export function useAccounts(): Accounts {
	const accounts = useContext(AccountContext);
	if (!accounts) throw new Error('AccountProvider is missing');
	return accounts;
}
