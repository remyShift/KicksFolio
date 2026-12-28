import type { ReactElement, ReactNode } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react-native';

import type { Accounts } from '../domain/accounts';
import type { Profiles } from '../domain/profiles';
import type { Sessions } from '../domain/sessions';
import { AccountProvider } from './AccountProvider';

/** Nothing here changes who is signed in. */
const NOBODY: Sessions = { follow: () => () => {}, signOut: async () => {} };
const NO_PROFILES: Profiles = {
	mine: async () => null,
	create: async () => {},
	change: async () => {},
	remove: async () => {},
};

/** For tests: the given adapters and a fresh cache, as the `wrapper` of `render` or `renderHook`. */
export function accountWrapper({
	accounts,
	sessions = NOBODY,
	profiles = NO_PROFILES,
}: {
	accounts: Accounts;
	sessions?: Sessions;
	profiles?: Profiles;
}) {
	const queryClient = new QueryClient({
		defaultOptions: {
			queries: { retryDelay: 1, gcTime: Infinity },
			mutations: { gcTime: Infinity },
		},
	});

	return function Wrapper({ children }: { children: ReactNode }) {
		return (
			<QueryClientProvider client={queryClient}>
				<AccountProvider
					accounts={accounts}
					sessions={sessions}
					profiles={profiles}
				>
					{children}
				</AccountProvider>
			</QueryClientProvider>
		);
	};
}

export const renderWithAccounts = (
	ui: ReactElement,
	accounts: Accounts,
	signedIn?: { sessions: Sessions; profiles: Profiles }
) => render(ui, { wrapper: accountWrapper({ accounts, ...signedIn }) });

/** Types in the fields named by their label, without leaving the last one. */
export async function fill(values: Record<string, string>) {
	for (const [label, text] of Object.entries(values)) {
		await fireEvent.changeText(screen.getByLabelText(label), text);
	}
}

export const send = (button: string) =>
	fireEvent(screen.getByText(button), 'touchEnd');
