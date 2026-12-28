import { useState } from 'react';

import { fireEvent, screen } from '@testing-library/react-native';

import { usePreferences } from '@/platform/preferences/preferences';

import { ADA } from '../../infra/accounts.contract';
import { createMemoryAccounts } from '../../infra/memory-accounts';
import {
	fill,
	renderWithAccounts,
	send,
} from '../../shared/render-with-accounts';
import { IdentityStep } from './IdentityStep';
import { ProfileStep } from './ProfileStep';
import { SignUpProvider } from './SignUpProvider';

const GRACE = {
	'Username*': 'Grace_06',
	'Email*': 'grace@example.com',
	'Password*': 'Correct-horse-2',
	'Confirm Password*': 'Correct-horse-2',
};

const onSignedUp = jest.fn();

/** The two screens, as the router stacks them: the first one stays. */
function SignUp() {
	const [step, setStep] = useState(1);
	return (
		<SignUpProvider>
			<IdentityStep
				onNext={() => setStep(2)}
				onSignIn={jest.fn()}
				onBack={jest.fn()}
			/>
			{step === 2 && (
				<ProfileStep
					onSignedUp={onSignedUp}
					onBack={() => setStep(1)}
				/>
			)}
		</SignUpProvider>
	);
}

async function setup() {
	const accounts = createMemoryAccounts([ADA]);
	await renderWithAccounts(<SignUp />, accounts);
	return accounts;
}

const SIZE = 'Sneaker Size* (EU)';

describe('signing up', () => {
	beforeEach(() => usePreferences.setState({ sizeUnit: 'EU' }));

	it('creates the account from both steps', async () => {
		const accounts = await setup();

		await fill(GRACE);
		await send('Next');
		await fill({ [SIZE]: '38,5' });
		await send('Sign Up');

		expect(accounts.state.created).toEqual([
			{
				username: 'Grace_06',
				email: 'grace@example.com',
				password: 'Correct-horse-2',
				size: 38.5,
				sizeUnit: 'EU',
				pictureUri: null,
			},
		]);
		expect(onSignedUp).toHaveBeenCalledWith({ isPictureSaved: true });
	});

	it('stops at the first step when the username is taken', async () => {
		await setup();

		await fill({ ...GRACE, 'Username*': ADA.username });
		await send('Next');

		expect(
			await screen.findByText('This username is already taken.')
		).toBeOnTheScreen();
		expect(screen.queryByLabelText(SIZE)).toBeNull();
	});

	it('does not take a failure for a free username', async () => {
		const accounts = await setup();
		accounts.isUsernameTaken = () => Promise.reject(new Error('Network'));

		await fill(GRACE);
		await send('Next');

		expect(
			await screen.findByText(
				'Your account could not be created. Try again.'
			)
		).toBeOnTheScreen();
		expect(screen.queryByLabelText(SIZE)).toBeNull();
	});

	it('says that the passwords differ', async () => {
		await setup();

		await fill({ ...GRACE, 'Confirm Password*': 'Other-horse-2' });
		await send('Next');

		expect(
			await screen.findByText("Passwords don't match.")
		).toBeOnTheScreen();
	});

	it('gives one message for several mistakes', async () => {
		await setup();

		await fill({ ...GRACE, 'Username*': 'G', 'Email*': 'grace' });
		await send('Next');

		expect(
			await screen.findByText('Please correct the errors in the form.')
		).toBeOnTheScreen();
	});

	it('says that the email has an account, and keeps what was typed', async () => {
		const accounts = await setup();

		await fill({ ...GRACE, 'Email*': ADA.email });
		await send('Next');
		await fill({ [SIZE]: '38' });
		await send('Sign Up');

		expect(
			await screen.findByText('This email address is already used.')
		).toBeOnTheScreen();
		expect(accounts.state.created).toEqual([]);

		await fireEvent.press(screen.getAllByTestId('back-button')[1]);
		expect(screen.getByLabelText('Username*').props.value).toBe('Grace_06');

		await send('Next');
		expect(screen.getByLabelText(SIZE).props.value).toBe('38');
	});
});
