import { createServer } from '@/platform/server';
import { UnreachableError } from '@/platform/unreachable';

import { createAuthClient } from './auth-client';

const realFetch = globalThis.fetch;
afterEach(() => {
	globalThis.fetch = realFetch;
});

function setup(answer: { status?: number; body?: unknown; cookies?: string }) {
	const { status = 200, body = {}, cookies } = answer;
	const fetch = jest.fn().mockResolvedValue(
		new Response(JSON.stringify(body), {
			status,
			headers: cookies ? { 'set-cookie': cookies } : {},
		})
	);
	globalThis.fetch = fetch;
	const saveCookie = jest.fn();
	const server = createServer({
		url: 'https://server.test',
		readCookie: () => 'session=ada',
		saveCookie,
	});
	return { auth: createAuthClient(server), fetch, saveCookie };
}

describe('the client of the accounts', () => {
	it('says which app is asking', async () => {
		const { auth, fetch } = setup({});

		await auth.signOut();

		expect(fetch).toHaveBeenCalledWith(
			'https://server.test/api/auth/sign-out',
			expect.objectContaining({
				headers: expect.objectContaining({
					'expo-origin': 'kicksfolio://',
					cookie: 'session=ada',
				}),
			})
		);
	});

	it('keeps the cookie of the session it opens, and only this one', async () => {
		const { auth, saveCookie } = setup({
			cookies:
				'other=1; Path=/, __Secure-better-auth.session_token=ada.signed%3D; Max-Age=604800; Secure',
		});

		await auth.signIn('ada@example.com', 'secret');

		expect(saveCookie.mock.calls).toEqual([
			['__Secure-better-auth.session_token=ada.signed%3D'],
		]);
	});

	it('forgets the session that is closed', async () => {
		const { auth, saveCookie } = setup({
			cookies: 'better-auth.session_token=; Max-Age=0',
		});

		await auth.signOut();

		expect(saveCookie.mock.calls).toEqual([[null]]);
	});

	it('leaves the session alone when the answer says nothing of it', async () => {
		const { auth, saveCookie } = setup({ cookies: 'other=1; Path=/' });

		await auth.sendResetLink('ada@example.com');

		expect(saveCookie).not.toHaveBeenCalled();
	});

	it.each([
		['INVALID_EMAIL_OR_PASSWORD', 'wrongCredentials'],
		['USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL', 'emailTaken'],
		['OAUTH_LINK_ERROR', 'passwordExpected'],
		['INVALID_TOKEN', 'linkExpired'],
	])('turns %s into %s', async (code, refusal) => {
		const { auth } = setup({ status: 401, body: { code, message: '' } });

		await expect(auth.signIn('ada@example.com', 'x')).rejects.toMatchObject(
			{ refusal }
		);
	});

	it.each([
		['of the accounts', { code: 'TOO_MANY', message: 'Wait' }],
		['of our server', { error: { code: 'TOO_MANY', message: 'Wait' } }],
	])('fails with an unexpected error %s', async (_, body) => {
		const { auth } = setup({ status: 429, body });

		await expect(auth.signOut()).rejects.toMatchObject({
			code: 'TOO_MANY',
			message: 'Wait',
		});
	});

	it('says when it cannot be reached', async () => {
		const { auth, fetch } = setup({});
		fetch.mockRejectedValue(new TypeError('Network request failed'));

		await expect(auth.signOut()).rejects.toThrow(UnreachableError);
	});
});

describe('the address that comes back from Google', () => {
	it('opens the session it holds', () => {
		const { auth, saveCookie } = setup({});
		const cookie = 'better-auth.session_token=ada.signed; Path=/';

		expect(
			auth.finishWithGoogle(
				`kicksfolio://auth?cookie=${encodeURIComponent(cookie)}`
			)
		).toBe('signedIn');
		expect(saveCookie.mock.calls).toEqual([
			['better-auth.session_token=ada.signed'],
		]);
	});

	it('says that the person refused', () => {
		const { auth, saveCookie } = setup({});

		expect(
			auth.finishWithGoogle('kicksfolio://auth?error=access_denied')
		).toBe('cancelled');
		expect(saveCookie).not.toHaveBeenCalled();
	});

	it('asks for the password of an account that nobody confirmed', () => {
		const { auth } = setup({});

		expect(() =>
			auth.finishWithGoogle('kicksfolio://auth?error=account_not_linked')
		).toThrow(expect.objectContaining({ refusal: 'passwordExpected' }));
	});

	it('fails without a session nor a reason', () => {
		const { auth } = setup({});

		expect(() => auth.finishWithGoogle('kicksfolio://auth')).toThrow(
			expect.objectContaining({ code: 'unknown' })
		);
	});
});
