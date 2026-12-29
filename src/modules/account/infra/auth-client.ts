import { readError, type Server, ServerError } from '@/platform/server';

import { AccountError, type ResetLink } from '../domain/accounts';

// Better Auth answers under /api/auth. This file alone knows its addresses, its
// cookie and its errors: another provider means writing it again, and nothing else.

/** It only answers the app when it knows the app is asking. */
const FROM_THE_APP = { 'expo-origin': 'kicksfolio://' };
const SIGNED_IN_URL = 'kicksfolio://auth';
const RESET_URL = 'kicksfolio://reset-password';

const REFUSALS: Record<string, AccountError['refusal']> = {
	INVALID_EMAIL_OR_PASSWORD: 'wrongCredentials',
	USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: 'emailTaken',
	OAUTH_LINK_ERROR: 'passwordExpected',
	account_not_linked: 'passwordExpected',
	INVALID_TOKEN: 'linkExpired',
};

function toRefusal(error: ServerError) {
	const refusal = REFUSALS[error.code];
	return refusal ? new AccountError(refusal) : error;
}

/** The name of the cookie starts with `__Secure-` over https. */
const readOpened = (cookies: string) =>
	/(?:__Secure-)?better-auth\.session_token=[^;,\s]+/.exec(cookies)?.[0];

const CLOSED_SESSION = /better-auth\.session_token=(?:[;,]|$)/;

export type AuthClient = ReturnType<typeof createAuthClient>;

/** Opens and closes the session of `server`. Throws an `AccountError` when refused. */
export function createAuthClient(server: Server) {
	async function post<Answer>(path: string, body: object): Promise<Answer> {
		const response = await server.send(
			'POST',
			`/api/auth${path}`,
			body,
			FROM_THE_APP
		);
		if (!response.ok) {
			// What fails around Better Auth answers like our routes.
			throw toRefusal(
				await readError(response, (answer) => answer.error ?? answer)
			);
		}
		const cookies = response.headers.get('set-cookie') ?? '';
		const opened = readOpened(cookies);
		if (opened) server.changeSession(opened);
		else if (CLOSED_SESSION.test(cookies)) server.changeSession(null);
		return response.json();
	}

	return {
		async signUp(email: string, password: string) {
			await post('/sign-up/email', { email, password, name: '' });
		},

		async signIn(email: string, password: string) {
			await post('/sign-in/email', { email, password });
		},

		async signInWithApple(token: string) {
			await post('/sign-in/social', {
				provider: 'apple',
				idToken: { token },
			});
		},

		/** The page to open in the browser, and the address it comes back to. */
		async startWithGoogle() {
			const { url } = await post<{ url: string }>('/sign-in/social', {
				provider: 'google',
				callbackURL: SIGNED_IN_URL,
			});
			// It gives the browser the cookie that Google's answer is checked with.
			const page = `${server.url}/api/auth/expo-authorization-proxy?authorizationURL=${encodeURIComponent(url)}`;
			return { page, returnUrl: SIGNED_IN_URL };
		},

		/** `address` is the one the page came back to. */
		finishWithGoogle(address: string): 'signedIn' | 'cancelled' {
			const values = new URLSearchParams(address.split('?')[1]);
			const opened = readOpened(values.get('cookie') ?? '');
			if (opened) {
				server.changeSession(opened);
				return 'signedIn';
			}
			const code = values.get('error') ?? 'unknown';
			if (code === 'access_denied') return 'cancelled';
			throw toRefusal(new ServerError(code, 'Google opened no session'));
		},

		async signOut() {
			await post('/sign-out', {});
		},

		async deleteAccount() {
			await post('/delete-user', {});
		},

		async sendResetLink(email: string) {
			await post('/request-password-reset', {
				email,
				redirectTo: RESET_URL,
			});
		},

		readResetLink(url: string): ResetLink {
			const [address, query] = url.split('?');
			if (address !== RESET_URL) return { problem: 'invalid' };
			const values = new URLSearchParams(query);
			if (values.has('error')) return { problem: 'expired' };
			const key = values.get('token');
			return key ? { key } : { problem: 'invalid' };
		},

		async resetPassword(key: string, password: string) {
			await post('/reset-password', {
				token: key,
				newPassword: password,
			});
		},
	};
}
