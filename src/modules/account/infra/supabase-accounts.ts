import type { SupabaseClient } from '@supabase/supabase-js';

import { AccountError, type Accounts } from '../domain/accounts';
import { toStoredSize } from './stored-size';

const RESET_URL = 'kicksfolio://reset-password';
const SIGNED_IN_URL = 'kicksfolio://auth';

const REFUSALS: Record<string, AccountError['refusal']> = {
	invalid_credentials: 'wrongCredentials',
	user_already_exists: 'emailTaken',
	email_exists: 'emailTaken',
	same_password: 'samePassword',
	otp_expired: 'linkExpired',
	bad_jwt: 'linkExpired',
	session_not_found: 'linkExpired',
	refresh_token_not_found: 'linkExpired',
	refresh_token_already_used: 'linkExpired',
	AuthSessionMissingError: 'linkExpired',
};

function check({ error }: { error: (Error & { code?: string }) | null }) {
	if (!error) return;
	const refusal = REFUSALS[error.code ?? error.name];
	throw refusal ? new AccountError(refusal) : error;
}

export function createSupabaseAccounts(
	supabase: SupabaseClient,
	{
		readPicture,
		openClient,
		askAppleToken,
		openSignInPage,
	}: {
		readPicture: (address: string) => Promise<ArrayBuffer>;
		/** A client with a session of its own, that nobody else follows. */
		openClient: () => SupabaseClient;
		/** Null when the person changes their mind. */
		askAppleToken: () => Promise<string | null>;
		/** The address the page ended on, or null when it was closed. */
		openSignInPage: (
			url: string,
			returnUrl: string
		) => Promise<string | null>;
	}
): Accounts {
	/** Despite its name, the function answers true when the value is taken. */
	const isTaken = async (what: 'username' | 'email', value: string) => {
		const { data, error } = await supabase.rpc(
			`check_${what}_availability`,
			{ [`${what}_to_check`]: value }
		);
		check({ error });
		return data === true;
	};

	const savePicture = async (accountId: string, pictureUri: string) => {
		const files = supabase.storage.from('profiles');
		const path = `${accountId}/${Date.now()}.jpg`;
		check(
			await files.upload(path, await readPicture(pictureUri), {
				contentType: 'image/jpeg',
			})
		);
		check(
			await supabase
				.from('users')
				.update({
					profile_picture: files.getPublicUrl(path).data.publicUrl,
				})
				.eq('id', accountId)
		);
	};

	return {
		signIn: async (email, password) =>
			check(await supabase.auth.signInWithPassword({ email, password })),

		signInWith: async (provider) => {
			if (provider === 'apple') {
				const token = await askAppleToken();
				if (!token) return 'cancelled';
				check(
					await supabase.auth.signInWithIdToken({ provider, token })
				);
				return 'signedIn';
			}

			const { data, error } = await supabase.auth.signInWithOAuth({
				provider,
				options: {
					redirectTo: SIGNED_IN_URL,
					skipBrowserRedirect: true,
				},
			});
			if (error) throw error;
			const url = await openSignInPage(data.url, SIGNED_IN_URL);
			if (!url) return 'cancelled';

			const values = new URLSearchParams(url.split(/[#?]/).at(-1));
			const access_token = values.get('access_token');
			const refresh_token = values.get('refresh_token');
			if (!access_token || !refresh_token) {
				throw new Error(
					values.get('error_description') ??
						'No session in the answer'
				);
			}
			const session = await supabase.auth.setSession({
				access_token,
				refresh_token,
			});
			if (session.error) throw session.error;
			return 'signedIn';
		},

		signUp: async ({
			email,
			password,
			username,
			size,
			sizeUnit,
			pictureUri,
		}) => {
			if (await isTaken('email', email)) {
				throw new AccountError('emailTaken');
			}
			if (await isTaken('username', username)) {
				throw new AccountError('usernameTaken');
			}
			const { data, error } = await supabase.auth.signUp({
				email,
				password,
				options: {
					data: {
						username,
						sneaker_size: toStoredSize(size, sizeUnit),
					},
				},
			});
			check({ error });
			if (!data.user) throw new Error('No account in the answer');
			if (!pictureUri) return { isPictureSaved: true };

			return savePicture(data.user.id, pictureUri).then(
				() => ({ isPictureSaved: true }),
				() => ({ isPictureSaved: false })
			);
		},

		isUsernameTaken: (username) => isTaken('username', username),

		sendResetLink: async (email) =>
			check(
				await supabase.auth.resetPasswordForEmail(email, {
					redirectTo: RESET_URL,
				})
			),

		readResetLink: (url) => {
			const key = url.split('#')[1] ?? '';
			const values = new URLSearchParams(key);
			if (values.get('error_code') === 'otp_expired') {
				return { problem: 'expired' };
			}
			const isWhole =
				url.startsWith(RESET_URL) &&
				values.get('access_token') &&
				values.get('refresh_token');
			return isWhole ? { key } : { problem: 'invalid' };
		},

		resetPassword: async (key, password) => {
			const values = new URLSearchParams(key);
			const { auth } = openClient();
			check(
				await auth.setSession({
					access_token: values.get('access_token') ?? '',
					refresh_token: values.get('refresh_token') ?? '',
				})
			);
			check(await auth.updateUser({ password }));
			await auth.signOut();
		},
	};
}
