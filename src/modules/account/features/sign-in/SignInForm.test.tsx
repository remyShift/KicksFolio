import { fireEvent, screen } from '@testing-library/react-native';

import { UnreachableError } from '@/platform/unreachable';

import { ADA } from '../../infra/accounts.contract';
import { createMemoryAccounts } from '../../infra/memory-accounts';
import {
	fill,
	renderWithAccounts,
	send,
} from '../../shared/render-with-accounts';
import { SignInForm } from './SignInForm';

async function setup() {
	const accounts = createMemoryAccounts([ADA]);
	const onSignedIn = jest.fn();
	await renderWithAccounts(
		<SignInForm
			onSignedIn={onSignedIn}
			onSignUp={jest.fn()}
			onForgotten={jest.fn()}
			onBack={jest.fn()}
		/>,
		accounts
	);
	return { accounts, onSignedIn };
}

const signIn = async (email: string, password: string) => {
	await fill({ 'Email*': email, 'Password*': password });
	await send('Login');
};

describe('SignInForm', () => {
	it('signs in, without leaving the last field first', async () => {
		const { accounts, onSignedIn } = await setup();

		await signIn(` ${ADA.email} `, ADA.password);

		expect(accounts.state.signedIn).toBe(ADA.email);
		expect(onSignedIn).toHaveBeenCalledTimes(1);
	});

	it('says that the password is wrong, until it is changed', async () => {
		const { onSignedIn } = await setup();

		await signIn(ADA.email, 'Wrong-horse-1');

		expect(
			await screen.findByText('Wrong email or password.')
		).toBeOnTheScreen();
		expect(onSignedIn).not.toHaveBeenCalled();

		await fireEvent(screen.getByLabelText('Password*'), 'focus');
		expect(screen.queryByTestId('error-message')).toBeNull();
	});

	it('says when it is not the fault of its user', async () => {
		const { accounts } = await setup();
		accounts.signIn = () => Promise.reject(new Error('Network'));

		await signIn(ADA.email, ADA.password);

		expect(
			await screen.findByText('You could not be signed in. Try again.')
		).toBeOnTheScreen();
	});

	it('says when the server cannot be reached', async () => {
		const { accounts } = await setup();
		accounts.signIn = () => Promise.reject(new UnreachableError());

		await signIn(ADA.email, ADA.password);

		expect(
			await screen.findByText(
				'The server does not answer. Check your connection, then try again.'
			)
		).toBeOnTheScreen();
	});

	it('checks an email when it is left', async () => {
		await setup();

		await fill({ 'Email*': 'ada@example' });
		await fireEvent(screen.getByLabelText('Email*'), 'blur');

		expect(
			await screen.findByText('Please enter a valid email address.')
		).toBeOnTheScreen();
	});

	it('sends once, when the button is pressed twice', async () => {
		const { accounts, onSignedIn } = await setup();
		const signInOnce = jest.spyOn(accounts, 'signIn');

		await fill({ 'Email*': ADA.email, 'Password*': ADA.password });
		await Promise.all([send('Login'), send('Login')]);

		expect(signInOnce).toHaveBeenCalledTimes(1);
		expect(onSignedIn).toHaveBeenCalledTimes(1);
	});
});
