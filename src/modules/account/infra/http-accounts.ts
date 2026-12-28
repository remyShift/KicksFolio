import { type Server, ServerError } from '@/platform/server';

import { AccountError, type Accounts } from '../domain/accounts';

const SIGNED_IN_URL = 'kicksfolio://auth';
const RESET_URL = 'kicksfolio://reset-password';

/** The codes of Better Auth, and `username_taken` from our own routes. */
const REFUSALS: Record<string, AccountError['refusal']> = {
	INVALID_EMAIL_OR_PASSWORD: 'wrongCredentials',
	USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: 'emailTaken',
	username_taken: 'usernameTaken',
	OAUTH_LINK_ERROR: 'passwordExpected',
	account_not_linked: 'passwordExpected',
	INVALID_TOKEN: 'linkExpired',
};

/** Throws again what the server refused, as an `AccountError` when it is one. */
export function refuse(error: unknown): never {
	const refusal = error instanceof ServerError && REFUSALS[error.code];
	throw refusal ? new AccountError(refusal) : error;
}

const post = (server: Server, path: string, body: object) =>
	server
		.call<unknown>('POST', `/api/auth${path}`, body)
		.then(() => undefined, refuse);

/** `server` keeps the session that signing in opens. */
export function createHttpAccounts(
	server: Server,
	{
		readPicture,
		askAppleToken,
		openSignInPage,
	}: {
		readPicture: (address: string) => Promise<ArrayBuffer>;
		/** Null when the person changes their mind. */
		askAppleToken: () => Promise<string | null>;
		/** The address the page ended on, or null when it was closed. */
		openSignInPage: (
			url: string,
			returnUrl: string
		) => Promise<string | null>;
	}
): Accounts {
	const isUsernameTaken = async (username: string) => {
		const { isAvailable } = await server.call<{ isAvailable: boolean }>(
			'GET',
			`/v1/usernames/${encodeURIComponent(username)}`
		);
		return !isAvailable;
	};

	return {
		signIn: (email, password) =>
			post(server, '/sign-in/email', { email, password }),

		async signInWith(provider) {
			if (provider === 'apple') {
				const token = await askAppleToken();
				if (!token) return 'cancelled';
				await post(server, '/sign-in/social', {
					provider,
					idToken: { token },
				});
				return 'signedIn';
			}

			const { url } = await server.call<{ url: string }>(
				'POST',
				'/api/auth/sign-in/social',
				{ provider, callbackURL: SIGNED_IN_URL }
			);
			// It gives the browser the cookie that Google's answer is checked with.
			const page = `${server.url}/api/auth/expo-authorization-proxy?authorizationURL=${encodeURIComponent(url)}`;
			const address = await openSignInPage(page, SIGNED_IN_URL);
			if (!address) return 'cancelled';

			const values = new URLSearchParams(address.split('?')[1]);
			if (server.openSession(values.get('cookie') ?? '')) {
				return 'signedIn';
			}
			const code = values.get('error') ?? 'unknown';
			if (code === 'access_denied') return 'cancelled';
			return refuse(new ServerError(code, 'Google opened no session'));
		},

		async signUp({
			email,
			password,
			username,
			size,
			sizeUnit,
			pictureUri,
		}) {
			// Before the account exists, so that another username can still be chosen.
			if (await isUsernameTaken(username)) {
				throw new AccountError('usernameTaken');
			}
			// The app sees the session once the account is complete.
			const { server: newcomer, keep } = server.apart();
			await post(newcomer, '/sign-up/email', {
				email,
				password,
				name: '',
			});
			try {
				await newcomer.call('PUT', '/v1/me/profile', {
					username,
					size,
					sizeUnit,
					instagramUsername: null,
					isInstagramVisible: false,
				});
			} catch (error) {
				// Otherwise the email would be taken at the next try.
				await post(newcomer, '/delete-user', { password }).catch(
					() => {}
				);
				refuse(error);
			}
			const isPictureSaved =
				!pictureUri ||
				(await readPicture(pictureUri)
					.then((picture) =>
						newcomer.call('PUT', '/v1/me/picture', picture)
					)
					.then(
						() => true,
						() => false
					));
			keep();
			return { isPictureSaved };
		},

		isUsernameTaken,

		sendResetLink: (email) =>
			post(server, '/request-password-reset', {
				email,
				redirectTo: RESET_URL,
			}),

		readResetLink: (url) => {
			const [address, query] = url.split('?');
			if (address !== RESET_URL) return { problem: 'invalid' };
			const values = new URLSearchParams(query);
			if (values.has('error')) return { problem: 'expired' };
			const key = values.get('token');
			return key ? { key } : { problem: 'invalid' };
		},

		resetPassword: (key, password) =>
			post(server, '/reset-password', {
				token: key,
				newPassword: password,
			}),
	};
}
