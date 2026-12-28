import { waitFor } from '@testing-library/react-native';

import { createFakeSupabase } from '@/__tests__/support/fake-supabase';

import { SESSION, USER } from './supabase-session.fixtures';
import { createSupabaseSessions } from './supabase-sessions';

const signInWith = { email: 'ada', password: 'x' };

function setup(...replies: Parameters<typeof createFakeSupabase>) {
	const { client } = createFakeSupabase(...replies);
	const sessions = createSupabaseSessions(client);
	const onChange = jest.fn();
	return { client, sessions, onChange };
}

describe('Supabase sessions', () => {
	it('follows who is signed in', async () => {
		const { client, sessions, onChange } = setup({ body: SESSION }, {});

		sessions.follow(onChange);
		await waitFor(() =>
			expect(onChange).toHaveBeenLastCalledWith('nobody')
		);

		await client.auth.signInWithPassword(signInWith);
		expect(onChange).toHaveBeenLastCalledWith({ accountId: 'ada' });

		await sessions.signOut();
		expect(onChange).toHaveBeenLastCalledWith('nobody');
	});

	it('keeps a sign in that comes before the first answer', async () => {
		const { client, sessions, onChange } = setup({ body: SESSION });
		let answer = () => {};
		const getSession = jest
			.spyOn(client.auth, 'getSession')
			.mockReturnValueOnce(
				new Promise((resolve) => {
					answer = () =>
						resolve({ data: { session: null }, error: null });
				})
			);

		sessions.follow(onChange);
		await waitFor(() => expect(getSession).toHaveBeenCalled());
		await client.auth.signInWithPassword(signInWith);
		answer();
		await new Promise((resolve) => setTimeout(resolve, 0));

		expect(onChange).toHaveBeenLastCalledWith({ accountId: 'ada' });
		expect(onChange).toHaveBeenCalledTimes(1);
	});

	it('takes a visitor without an account for nobody', async () => {
		const { client, sessions, onChange } = setup({
			body: { ...SESSION, user: { ...USER, is_anonymous: true } },
		});
		await client.auth.signInWithPassword(signInWith);

		sessions.follow(onChange);

		await waitFor(() =>
			expect(onChange).toHaveBeenLastCalledWith('nobody')
		);
	});

	it('stays signed in when the session cannot be renewed for now', async () => {
		jest.useFakeTimers();
		const { client, sessions, onChange } = setup(
			{ body: { ...SESSION, expires_at: 1 } },
			...Array.from({ length: 40 }, () => ({ status: 503 }))
		);
		await client.auth.signInWithPassword(signInWith);

		sessions.follow(onChange);
		await jest.advanceTimersByTimeAsync(2 * 60 * 1000);
		jest.useRealTimers();

		expect(onChange).toHaveBeenLastCalledWith('unreachable');
		expect(onChange).not.toHaveBeenCalledWith('nobody');
	});

	it('says when signing out fails', async () => {
		const { client, sessions, onChange } = setup(
			{ body: SESSION },
			{ status: 503 }
		);
		await client.auth.signInWithPassword(signInWith);
		sessions.follow(onChange);

		await expect(sessions.signOut()).rejects.toThrow();
		expect(onChange).not.toHaveBeenCalledWith('nobody');
	});

	it('stops following', async () => {
		const { client, sessions, onChange } = setup({ body: SESSION });
		sessions.follow(onChange)();

		await client.auth.signInWithPassword(signInWith);

		expect(onChange).not.toHaveBeenCalledWith({ accountId: 'ada' });
	});
});
