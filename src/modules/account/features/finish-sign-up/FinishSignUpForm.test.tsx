import { render, screen, waitFor } from '@testing-library/react-native';

import { ADA } from '../../infra/accounts.contract';
import { createMemoryAccounts } from '../../infra/memory-accounts';
import { createMemoryProfiles } from '../../infra/memory-profiles';
import { createMemorySessions } from '../../infra/memory-sessions';
import { useMyAccount } from '../../shared/my-account';
import { accountWrapper, fill, send } from '../../shared/render-with-accounts';
import { FinishSignUpForm } from './FinishSignUpForm';

/** The app follows the account while the form is shown. */
function FormInApp({ onFinished }: { onFinished: () => void }) {
	useMyAccount();
	return <FinishSignUpForm onFinished={onFinished} onBack={jest.fn()} />;
}

async function setup() {
	const profiles = createMemoryProfiles();
	const onFinished = jest.fn();
	await render(<FormInApp onFinished={onFinished} />, {
		wrapper: accountWrapper({
			accounts: createMemoryAccounts([ADA]),
			sessions: createMemorySessions({ accountId: 'bob' }),
			profiles,
		}),
	});
	return { profiles, onFinished };
}

const finish = async (username: string, size: string) => {
	await fill({ 'Username*': username, 'Sneaker Size* (US)': size });
	await send('Sign Up');
};

describe('FinishSignUpForm', () => {
	it('creates the profile', async () => {
		const { profiles, onFinished } = await setup();

		await finish('Bob', '9,5');

		await waitFor(() => expect(onFinished).toHaveBeenCalledTimes(1));
		expect(await profiles.mine('bob')).toMatchObject({
			username: 'Bob',
			size: 9.5,
			sizeUnit: 'US',
		});
	});

	it('refuses a username that is taken, whatever its case', async () => {
		const { profiles, onFinished } = await setup();

		await finish(ADA.username.toLowerCase(), '9.5');

		expect(
			await screen.findByText('This username is already taken.')
		).toBeOnTheScreen();
		expect(await profiles.mine('bob')).toBeNull();
		expect(onFinished).not.toHaveBeenCalled();
	});

	it('can be sent again when the new profile could not be read', async () => {
		const { profiles, onFinished } = await setup();
		const mine = jest.spyOn(profiles, 'mine');
		mine.mockRejectedValue(new Error('No network'));

		await finish('Bob', '9.5');
		expect(
			await screen.findByText(/^An error occurred while completing/)
		).toBeOnTheScreen();

		mine.mockRestore();
		await send('Sign Up');

		await waitFor(() =>
			expect(
				screen.queryByText(/^An error occurred while completing/)
			).toBeNull()
		);
		expect(
			screen.queryByText('This username is already taken.')
		).toBeNull();
		expect(onFinished).toHaveBeenCalledTimes(1);
	});

	it('checks the fields first', async () => {
		const { profiles } = await setup();

		await finish('Bob', '60');

		expect(
			await screen.findByText(/^Sneaker size must be/)
		).toBeOnTheScreen();
		expect(await profiles.mine('bob')).toBeNull();
	});
});
