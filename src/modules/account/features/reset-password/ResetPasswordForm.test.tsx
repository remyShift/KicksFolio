import { useLinkingURL } from 'expo-linking';

import { screen } from '@testing-library/react-native';

import { ADA } from '../../infra/accounts.contract';
import { createMemoryAccounts } from '../../infra/memory-accounts';
import {
	fill,
	renderWithAccounts,
	send,
} from '../../shared/render-with-accounts';
import { ResetPasswordForm } from './ResetPasswordForm';

jest.mock('expo-linking', () => ({ useLinkingURL: jest.fn() }));

const NEW_PASSWORD = 'Correct-horse-2';

async function setup({ link }: { link?: string | null } = {}) {
	const accounts = createMemoryAccounts([ADA]);
	await accounts.sendResetLink(ADA.email);
	jest.mocked(useLinkingURL).mockReturnValue(
		link === undefined ? accounts.state.resetLinks[0].url : link
	);
	const onChanged = jest.fn();
	const onAskLink = jest.fn();
	await renderWithAccounts(
		<ResetPasswordForm
			onChanged={onChanged}
			onAskLink={onAskLink}
			onBack={jest.fn()}
		/>,
		accounts
	);
	return { accounts, onChanged, onAskLink };
}

const choose = async (password: string) => {
	await fill({ 'Password*': password, 'Confirm Password*': password });
	await send('Save');
};

describe('ResetPasswordForm', () => {
	it('changes the password of the account that got the link', async () => {
		const { accounts, onChanged } = await setup();

		await choose(NEW_PASSWORD);

		expect(onChanged).toHaveBeenCalledTimes(1);
		await accounts.signIn(ADA.email, NEW_PASSWORD);
		expect(accounts.state.signedIn).toBe(ADA.email);
	});

	it('refuses the password in use', async () => {
		const { onChanged } = await setup();

		await choose(ADA.password);

		expect(
			await screen.findByText(
				'The new password must be different from the old one.'
			)
		).toBeOnTheScreen();
		expect(onChanged).not.toHaveBeenCalled();
	});

	it.each([['kicksfolio://reset-password'], [null]])(
		'offers a new link when it got %s',
		async (link) => {
			const { onAskLink } = await setup({ link });

			expect(
				screen.getByText(
					'The reset link is invalid. Please request a new one.'
				)
			).toBeOnTheScreen();
			expect(screen.queryByLabelText('Password*')).toBeNull();

			await send('Ask for a new link');
			expect(onAskLink).toHaveBeenCalledTimes(1);
		}
	);
});
