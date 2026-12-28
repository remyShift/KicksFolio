import type { ReactElement } from 'react';

import { fireEvent, render, screen } from '@testing-library/react-native';

import type { Accounts } from '../domain/accounts';
import { AccountProvider } from './AccountProvider';

/** For tests. */
export const renderWithAccounts = (ui: ReactElement, accounts: Accounts) =>
	render(<AccountProvider accounts={accounts}>{ui}</AccountProvider>);

/** Types in the fields named by their label, without leaving the last one. */
export async function fill(values: Record<string, string>) {
	for (const [label, text] of Object.entries(values)) {
		await fireEvent.changeText(screen.getByLabelText(label), text);
	}
}

export const send = (button: string) =>
	fireEvent(screen.getByText(button), 'touchEnd');
