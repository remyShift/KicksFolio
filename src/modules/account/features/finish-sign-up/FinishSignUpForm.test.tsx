import { render, screen, waitFor } from '@testing-library/react-native';

import { ADA } from '../../infra/accounts.contract';
import { createMemoryAccounts } from '../../infra/memory-accounts';
import { createMemoryProfiles } from '../../infra/memory-profiles';
import { createMemorySessions } from '../../infra/memory-sessions';
import { accountWrapper, fill, send } from '../../shared/render-with-accounts';
import { FinishSignUpForm } from './FinishSignUpForm';

async function setup() {
	const profiles = createMemoryProfiles();
	const onFinished = jest.fn();
	await render(
		<FinishSignUpForm onFinished={onFinished} onBack={jest.fn()} />,
		{
			wrapper: accountWrapper({
				accounts: createMemoryAccounts([ADA]),
				sessions: createMemorySessions({ accountId: 'bob' }),
				profiles,
			}),
		}
	);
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

	it('checks the fields first', async () => {
		const { profiles } = await setup();

		await finish('Bob', '60');

		expect(
			await screen.findByText(/^Sneaker size must be/)
		).toBeOnTheScreen();
		expect(await profiles.mine('bob')).toBeNull();
	});
});
