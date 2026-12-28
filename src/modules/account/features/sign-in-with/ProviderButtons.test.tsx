import Toast from 'react-native-toast-message';

import { fireEvent, screen, waitFor } from '@testing-library/react-native';

import { AccountError, type Accounts } from '../../domain/accounts';
import { createMemoryAccounts } from '../../infra/memory-accounts';
import { renderWithAccounts } from '../../shared/render-with-accounts';
import { ProviderButtons } from './ProviderButtons';

// The setup file replaces it everywhere.
jest.unmock('@/hooks/ui/useToast');

async function press(
	label: string,
	signInWith: Accounts['signInWith'] = async () => 'signedIn'
) {
	const accounts = { ...createMemoryAccounts(), signInWith };
	const signIn = jest.spyOn(accounts, 'signInWith');
	const onChosen = jest.fn();
	const onSignedIn = jest.fn();
	await renderWithAccounts(
		<ProviderButtons onChosen={onChosen} onSignedIn={onSignedIn} />,
		accounts
	);
	await fireEvent.press(screen.getByText(label));
	await waitFor(() => expect(signIn).toHaveBeenCalled());
	return { signIn, onChosen, onSignedIn };
}

describe('ProviderButtons', () => {
	let showToast: jest.SpyInstance;

	beforeEach(() => {
		showToast = jest.spyOn(Toast, 'show').mockImplementation(() => {});
	});

	it.each([
		['Continue with Google', 'google'],
		['Continue with Apple', 'apple'],
	])('%s', async (label, provider) => {
		const { signIn, onChosen, onSignedIn } = await press(label);

		expect(signIn.mock.lastCall?.[0]).toBe(provider);
		expect(onChosen).toHaveBeenCalledTimes(1);
		await waitFor(() => expect(onSignedIn).toHaveBeenCalledTimes(1));
	});

	it('says nothing when the person changes their mind', async () => {
		const { onSignedIn } = await press(
			'Continue with Google',
			async () => 'cancelled'
		);

		expect(onSignedIn).not.toHaveBeenCalled();
		expect(showToast).not.toHaveBeenCalled();
	});

	it('says when the address expects a password', async () => {
		await press('Continue with Google', () =>
			Promise.reject(new AccountError('passwordExpected'))
		);

		await waitFor(() =>
			expect(showToast).toHaveBeenCalledWith(
				expect.objectContaining({
					text2: 'This address already has an account. Sign in with its password.',
				})
			)
		);
	});

	it('says when it fails', async () => {
		await press('Continue with Google', () =>
			Promise.reject(new Error('Failed'))
		);

		await waitFor(() =>
			expect(showToast).toHaveBeenCalledWith(
				expect.objectContaining({
					type: 'error',
					text1: 'Google Sign-In failed',
				})
			)
		);
	});
});
