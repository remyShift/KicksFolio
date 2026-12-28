import { createFakeSupabase } from '@/__tests__/support/fake-supabase';

import { ADA } from './accounts.contract';
import { createSupabaseAccounts } from './supabase-accounts';
import { ACCESS_TOKEN, SESSION, USER } from './supabase-session.fixtures';

const FREE = { body: false };
const TAKEN = { body: true };
const refusal = (error_code: string, status = 422) => ({
	status,
	body: { error_code, msg: 'refused' },
});

const RESET_KEY = `access_token=${ACCESS_TOKEN}&refresh_token=refresh&type=recovery`;

const askAppleToken = jest.fn<Promise<string | null>, []>();
const openSignInPage = jest.fn<
	Promise<string | null>,
	[url: string, returnUrl: string]
>();

function setup(...replies: Parameters<typeof createFakeSupabase>) {
	const { client, requests } = createFakeSupabase(...replies);
	const accounts = createSupabaseAccounts(client, {
		readPicture: async () => new ArrayBuffer(3),
		openClient: () => client,
		askAppleToken,
		openSignInPage,
	});
	return { accounts, client, requests };
}

const pathsOf = (requests: { url: URL }[]) =>
	requests.map(({ url }) => url.pathname);

describe('Supabase accounts', () => {
	describe('sign in', () => {
		it('opens the session', async () => {
			const { accounts, client } = setup({ body: SESSION });

			await accounts.signIn(ADA.email, ADA.password);

			const { data } = await client.auth.getSession();
			expect(data.session?.user.id).toBe('ada');
		});

		it('tells wrong credentials from a failure', async () => {
			const wrong = setup(refusal('invalid_credentials', 400));
			await expect(
				wrong.accounts.signIn(ADA.email, 'nope')
			).rejects.toMatchObject({ refusal: 'wrongCredentials' });

			const down = setup(refusal('unexpected_failure', 500));
			await expect(
				down.accounts.signIn(ADA.email, 'nope')
			).rejects.not.toHaveProperty('refusal');
		});
	});

	describe('sign in with Google', () => {
		const RETURN_URL = 'kicksfolio://auth';

		it('opens the page of Google, then the session it comes back with', async () => {
			const { accounts, client } = setup({ body: USER });
			openSignInPage.mockResolvedValue(
				`${RETURN_URL}#access_token=${ACCESS_TOKEN}&refresh_token=refresh`
			);

			expect(await accounts.signInWith('google')).toBe('signedIn');

			const [url, returnUrl] = openSignInPage.mock.lastCall!;
			expect(url).toContain('provider=google');
			expect(returnUrl).toBe(RETURN_URL);
			const { data } = await client.auth.getSession();
			expect(data.session?.user.id).toBe('ada');
		});

		it('does nothing when the page is closed', async () => {
			const { accounts, requests } = setup();
			openSignInPage.mockResolvedValue(null);

			expect(await accounts.signInWith('google')).toBe('cancelled');
			expect(requests).toHaveLength(0);
		});

		it('fails with the words of Google', async () => {
			const { accounts } = setup();
			openSignInPage.mockResolvedValue(
				`${RETURN_URL}?error=server_error&error_description=No+email`
			);

			await expect(accounts.signInWith('google')).rejects.toThrow(
				'No email'
			);
		});
	});

	describe('sign in with Apple', () => {
		it('opens the session with the token of the phone', async () => {
			const { accounts, requests } = setup({ body: SESSION });
			askAppleToken.mockResolvedValue('apple-token');

			expect(await accounts.signInWith('apple')).toBe('signedIn');
			expect(requests[0].body).toMatchObject({
				provider: 'apple',
				id_token: 'apple-token',
			});
		});

		it('does nothing when it is refused', async () => {
			const { accounts, requests } = setup();
			askAppleToken.mockResolvedValue(null);

			expect(await accounts.signInWith('apple')).toBe('cancelled');
			expect(requests).toHaveLength(0);
		});
	});

	describe('sign up', () => {
		it('sends what the profile is made from', async () => {
			const { accounts, requests } = setup(FREE, FREE, { body: SESSION });

			expect(await accounts.signUp(ADA)).toEqual({
				isPictureSaved: true,
			});
			expect(requests[2].body).toMatchObject({
				email: ADA.email,
				password: ADA.password,
				data: { username: 'Ada_90', sneaker_size: 42.5 },
			});
			expect(requests).toHaveLength(3);
		});

		it('creates nothing when the email or the username is taken', async () => {
			const email = setup(TAKEN);
			await expect(email.accounts.signUp(ADA)).rejects.toMatchObject({
				refusal: 'emailTaken',
			});
			expect(email.requests).toHaveLength(1);

			const username = setup(FREE, TAKEN);
			await expect(username.accounts.signUp(ADA)).rejects.toMatchObject({
				refusal: 'usernameTaken',
			});
			expect(username.requests).toHaveLength(2);
		});

		it('saves the picture in the folder of the account', async () => {
			const { accounts, requests } = setup(
				FREE,
				FREE,
				{ body: SESSION },
				{ body: { Key: 'profiles/ada/1.jpg' } },
				{ status: 204 }
			);

			expect(
				await accounts.signUp({ ...ADA, pictureUri: 'file:///me.jpg' })
			).toEqual({ isPictureSaved: true });

			const { pathname } = requests[3].url;
			expect(pathname).toMatch(
				/^\/storage\/v1\/object\/profiles\/ada\/\d+\.jpg$/
			);
			expect(requests[4].url.searchParams.get('id')).toBe('eq.ada');
			expect(requests[4].body).toEqual({
				profile_picture: expect.stringContaining('/profiles/ada/'),
			});
		});

		it('keeps the account when the picture is refused', async () => {
			const { accounts } = setup(
				FREE,
				FREE,
				{ body: SESSION },
				{ status: 403, body: { message: 'refused' } }
			);

			expect(
				await accounts.signUp({ ...ADA, pictureUri: 'file:///me.jpg' })
			).toEqual({ isPictureSaved: false });
		});
	});

	describe('reset link', () => {
		it('asks for a link that opens the app', async () => {
			const { accounts, requests } = setup({ body: {} });

			await accounts.sendResetLink(ADA.email);

			expect(requests[0].url.searchParams.get('redirect_to')).toBe(
				'kicksfolio://reset-password'
			);
			expect(requests[0].body).toMatchObject({ email: ADA.email });
		});

		it.each([
			[RESET_KEY, { key: RESET_KEY }],
			[
				'error=access_denied&error_code=otp_expired',
				{ problem: 'expired' },
			],
			['error=server_error', { problem: 'invalid' }],
			['access_token=alone', { problem: 'invalid' }],
			['', { problem: 'invalid' }],
		])('reads %s', (fragment, link) => {
			const { accounts } = setup();

			expect(
				accounts.readResetLink(
					`kicksfolio://reset-password#${fragment}`
				)
			).toEqual(link);
		});

		it('changes the password, then closes the session of the link', async () => {
			const { accounts, client, requests } = setup(
				{ body: USER },
				{ body: USER },
				{ status: 204 }
			);

			await accounts.resetPassword(RESET_KEY, 'Another-horse-2');

			expect(pathsOf(requests)).toEqual([
				'/auth/v1/user',
				'/auth/v1/user',
				'/auth/v1/logout',
			]);
			expect(requests[1].body).toMatchObject({
				password: 'Another-horse-2',
			});
			const { data } = await client.auth.getSession();
			expect(data.session).toBeNull();
		});

		it.each([
			['samePassword', [{ body: USER }, refusal('same_password')]],
			['linkExpired', [refusal('session_not_found', 403)]],
		])('says %s', async (reason, replies) => {
			const { accounts } = setup(...replies);

			await expect(
				accounts.resetPassword(RESET_KEY, ADA.password)
			).rejects.toMatchObject({ refusal: reason });
		});
	});

	it('asks whether a username is taken', async () => {
		const { accounts, requests } = setup(TAKEN);

		expect(await accounts.isUsernameTaken('Ada_90')).toBe(true);
		expect(requests[0].body).toEqual({ username_to_check: 'Ada_90' });
	});
});
