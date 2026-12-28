import AsyncStorage from '@react-native-async-storage/async-storage';

import { act, renderHook, waitFor } from '@testing-library/react-native';

import type { Profile } from '../domain/profiles';
import type { Session } from '../domain/sessions';
import { createMemoryAccounts } from '../infra/memory-accounts';
import { createMemoryProfiles } from '../infra/memory-profiles';
import { createMemorySessions } from '../infra/memory-sessions';
import { useEndSession, useMyAccount, useRefreshMyAccount } from './my-account';
import { accountWrapper } from './render-with-accounts';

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

async function setup(first: Session, profiles = createMemoryProfiles([ADA])) {
	const sessions = createMemorySessions(first);
	const { result, unmount } = await renderHook(
		() => ({
			account: useMyAccount(),
			refresh: useRefreshMyAccount(),
			endSession: useEndSession(),
		}),
		{
			wrapper: accountWrapper({
				accounts: createMemoryAccounts(),
				sessions,
				profiles,
			}),
		}
	);
	return { result, sessions, unmount };
}

type Result = Awaited<ReturnType<typeof setup>>['result'];
const expectStatus = (result: Result, status: string) =>
	waitFor(() => expect(result.current.account.status).toBe(status));

const offline = () => Promise.reject(new Error('offline'));

describe('useMyAccount', () => {
	it('follows who signs in and out', async () => {
		const { result, sessions } = await setup('nobody');
		await expectStatus(result, 'signedOut');

		await act(async () => sessions.change({ accountId: 'ada' }));
		await waitFor(() =>
			expect(result.current.account).toEqual({
				status: 'signedIn',
				profile: ADA,
			})
		);

		await act(async () => sessions.signOut());
		await expectStatus(result, 'signedOut');
	});

	it('stays signed in when the app opens without the network', async () => {
		const before = await setup({ accountId: 'ada' });
		await expectStatus(before.result, 'signedIn');
		await before.unmount();

		const { result, sessions } = await setup('unreachable');
		await expectStatus(result, 'signedIn');

		await act(async () => sessions.change('nobody'));
		await expectStatus(result, 'signedOut');
		expect(await AsyncStorage.getItem('account-id')).toBeNull();
	});

	it('has nobody to show when nobody was ever signed in', async () => {
		const { result } = await setup('unreachable');

		await expectStatus(result, 'signedOut');
	});

	it('tells an unfinished sign up from a failure', async () => {
		const unfinished = await setup({ accountId: 'bob' });
		await expectStatus(unfinished.result, 'unfinished');

		const profiles = createMemoryProfiles([ADA]);
		const mine = jest.spyOn(profiles, 'mine').mockImplementation(offline);
		const { result } = await setup({ accountId: 'ada' }, profiles);
		await expectStatus(result, 'unreachable');

		mine.mockRestore();
		await act(() => result.current.refresh());
		await expectStatus(result, 'signedIn');
	});

	it('is still unreachable while it tries again', async () => {
		const profiles = createMemoryProfiles([ADA]);
		const mine = jest.spyOn(profiles, 'mine').mockImplementation(offline);
		const { result } = await setup({ accountId: 'ada' }, profiles);
		await expectStatus(result, 'unreachable');

		let answer: (profile: Profile) => void = () => {};
		mine.mockReturnValue(new Promise((resolve) => (answer = resolve)));
		await act(async () => {
			void result.current.refresh();
			// The cache tells the screens a moment later.
			await new Promise((resolve) => setTimeout(resolve, 10));
		});
		expect(mine).toHaveBeenCalledTimes(3);
		expect(result.current.account.status).toBe('unreachable');

		await act(async () => answer(ADA));
		await expectStatus(result, 'signedIn');
	});

	it('forgets a failed read when the session ends', async () => {
		const profiles = createMemoryProfiles([ADA]);
		const mine = jest.spyOn(profiles, 'mine').mockImplementation(offline);
		const { result, sessions } = await setup(
			{ accountId: 'ada' },
			profiles
		);
		await expectStatus(result, 'unreachable');
		await act(() => result.current.endSession());
		await expectStatus(result, 'signedOut');

		mine.mockReturnValue(new Promise(() => {}));
		await act(async () => sessions.change({ accountId: 'ada' }));

		expect(result.current.account.status).toBe('loading');
	});
});
