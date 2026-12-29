import { type Server, ServerError } from '@/platform/server';

import { AccountError, type Accounts } from '../domain/accounts';
import { createAuthClient } from './auth-client';

/** Throws again what our routes refused, as an `AccountError` when it is one. */
export function refuse(error: unknown): never {
	const isTaken =
		error instanceof ServerError && error.code === 'username_taken';
	throw isTaken ? new AccountError('usernameTaken') : error;
}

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
	const auth = createAuthClient(server);
	const isUsernameTaken = async (username: string) => {
		const { isAvailable } = await server.call<{ isAvailable: boolean }>(
			'GET',
			`/v1/usernames/${encodeURIComponent(username)}`
		);
		return !isAvailable;
	};

	return {
		signIn: auth.signIn,

		async signInWith(provider) {
			if (provider === 'apple') {
				const token = await askAppleToken();
				if (!token) return 'cancelled';
				await auth.signInWithApple(token);
				return 'signedIn';
			}

			const { page, returnUrl } = await auth.startWithGoogle();
			const address = await openSignInPage(page, returnUrl);
			return address ? auth.finishWithGoogle(address) : 'cancelled';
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
			const newcomerAuth = createAuthClient(newcomer);
			await newcomerAuth.signUp(email, password);
			try {
				await newcomer.call('PUT', '/v1/me/profile', {
					username,
					size,
					sizeUnit,
					instagramUsername: null,
					isInstagramVisible: true,
				});
			} catch (error) {
				// Otherwise the email would be taken at the next try.
				await newcomerAuth.deleteAccount().catch(() => {});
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

		sendResetLink: auth.sendResetLink,
		readResetLink: auth.readResetLink,
		resetPassword: auth.resetPassword,
	};
}
