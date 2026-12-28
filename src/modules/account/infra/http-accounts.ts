import { type Server, ServerError } from '@/platform/server';

import { AccountError, type Accounts } from '../domain/accounts';

const RESET_URL = 'kicksfolio://reset-password';

/** The codes of Better Auth, and `username_taken` from our own routes. */
const REFUSALS: Record<string, AccountError['refusal']> = {
	INVALID_EMAIL_OR_PASSWORD: 'wrongCredentials',
	USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: 'emailTaken',
	username_taken: 'usernameTaken',
	INVALID_TOKEN: 'linkExpired',
};

function refuse(error: unknown): never {
	const refusal = error instanceof ServerError && REFUSALS[error.code];
	throw refusal ? new AccountError(refusal) : error;
}

/**
 * `server` keeps the session that signing in opens. Google and Apple are not
 * written yet: the app does not use this adapter before they are.
 */
export function createHttpAccounts(
	server: Server,
	readPicture: (address: string) => Promise<ArrayBuffer>
): Omit<Accounts, 'signInWith'> {
	const post = (path: string, body: object) =>
		server
			.call<unknown>('POST', `/api/auth${path}`, body)
			.then(() => undefined, refuse);

	const isUsernameTaken = async (username: string) => {
		const { isAvailable } = await server.call<{ isAvailable: boolean }>(
			'GET',
			`/v1/usernames/${encodeURIComponent(username)}`
		);
		return !isAvailable;
	};

	return {
		signIn: (email, password) =>
			post('/sign-in/email', { email, password }),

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
			await post('/sign-up/email', { email, password, name: '' });
			try {
				await server.call('PUT', '/v1/me/profile', {
					username,
					size,
					sizeUnit,
					instagramUsername: null,
					isInstagramVisible: false,
				});
			} catch (error) {
				// Otherwise the email would be taken at the next try.
				await post('/delete-user', { password }).catch(() => {});
				refuse(error);
			}
			if (!pictureUri) return { isPictureSaved: true };

			return readPicture(pictureUri)
				.then((picture) =>
					server.call('PUT', '/v1/me/picture', picture)
				)
				.then(
					() => ({ isPictureSaved: true }),
					() => ({ isPictureSaved: false })
				);
		},

		isUsernameTaken,

		sendResetLink: (email) =>
			post('/request-password-reset', { email, redirectTo: RESET_URL }),

		readResetLink: (url) => {
			const [address, query] = url.split('?');
			if (address !== RESET_URL) return { problem: 'invalid' };
			const values = new URLSearchParams(query);
			if (values.has('error')) return { problem: 'expired' };
			const key = values.get('token');
			return key ? { key } : { problem: 'invalid' };
		},

		resetPassword: (key, password) =>
			post('/reset-password', { token: key, newPassword: password }),
	};
}
