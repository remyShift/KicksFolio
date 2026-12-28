import { screen } from '@testing-library/react-native';

import { ADA } from '../../infra/accounts.contract';
import { createMemoryAccounts } from '../../infra/memory-accounts';
import {
	fill,
	renderWithAccounts,
	send,
} from '../../shared/render-with-accounts';
import { AskResetLinkForm } from './AskResetLinkForm';

async function setup() {
	const accounts = createMemoryAccounts([ADA]);
	const onSent = jest.fn();
	await renderWithAccounts(
		<AskResetLinkForm onSent={onSent} onBack={jest.fn()} />,
		accounts
	);
	return { accounts, onSent };
}

describe('AskResetLinkForm', () => {
	it('sends the link', async () => {
		const { accounts, onSent } = await setup();

		await fill({ 'Email*': ADA.email });
		await send('Send');

		expect(accounts.state.resetLinks).toHaveLength(1);
		expect(onSent).toHaveBeenCalledTimes(1);
	});

	it('does not tell that an email has no account', async () => {
		const { accounts, onSent } = await setup();

		await fill({ 'Email*': 'nobody@example.com' });
		await send('Send');

		expect(accounts.state.resetLinks).toHaveLength(0);
		expect(onSent).toHaveBeenCalledTimes(1);
		expect(screen.queryByTestId('error-message')).toBeNull();
	});

	it('stays when the email could not be sent', async () => {
		const { accounts, onSent } = await setup();
		accounts.sendResetLink = () => Promise.reject(new Error('Network'));

		await fill({ 'Email*': ADA.email });
		await send('Send');

		expect(
			await screen.findByText('The email could not be sent. Try again.')
		).toBeOnTheScreen();
		expect(onSent).not.toHaveBeenCalled();
	});
});
