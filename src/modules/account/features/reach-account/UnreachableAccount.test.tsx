import { Text } from 'react-native';

import { screen, waitFor } from '@testing-library/react-native';

import type { Profile } from '../../domain/profiles';
import { createMemoryAccounts } from '../../infra/memory-accounts';
import { createMemoryProfiles } from '../../infra/memory-profiles';
import { createMemorySessions } from '../../infra/memory-sessions';
import { useMyAccount } from '../../shared/my-account';
import { renderWithAccounts, send } from '../../shared/render-with-accounts';
import { UnreachableAccount } from './UnreachableAccount';

const ADA: Profile = {
	id: 'ada',
	email: 'ada@example.com',
	username: 'Ada_90',
	size: 42.5,
	sizeUnit: 'EU',
	pictureUrl: null,
	instagram: null,
	isInstagramVisible: true,
};

function App({ onSignOut }: { onSignOut: () => void }) {
	const account = useMyAccount();
	if (account.status === 'unreachable') {
		return <UnreachableAccount onSignOut={onSignOut} />;
	}
	return (
		account.status === 'signedIn' && (
			<Text>Hello {account.profile.username}</Text>
		)
	);
}

async function setup() {
	const profiles = createMemoryProfiles([ADA]);
	const mine = jest
		.spyOn(profiles, 'mine')
		.mockRejectedValue(new Error('offline'));
	const onSignOut = jest.fn();
	await renderWithAccounts(
		<App onSignOut={onSignOut} />,
		createMemoryAccounts(),
		{ sessions: createMemorySessions({ accountId: 'ada' }), profiles }
	);
	await screen.findByText(/could not be loaded/);
	return { mine, onSignOut };
}

describe('UnreachableAccount', () => {
	it('gives the app back once the account can be read again', async () => {
		const { mine } = await setup();

		mine.mockRestore();
		await send('Try again');

		expect(await screen.findByText('Hello Ada_90')).toBeOnTheScreen();
	});

	it('stays there while the account still cannot be read', async () => {
		const { mine } = await setup();
		const tries = mine.mock.calls.length;

		await send('Try again');

		await waitFor(() =>
			expect(mine.mock.calls.length).toBeGreaterThan(tries)
		);
		expect(screen.getByText(/could not be loaded/)).toBeOnTheScreen();
	});

	it('lets someone sign out without the network', async () => {
		const { onSignOut } = await setup();

		await send('Logout');

		expect(onSignOut).toHaveBeenCalledTimes(1);
	});
});
