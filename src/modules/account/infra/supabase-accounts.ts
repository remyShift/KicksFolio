import type { SupabaseClient } from '@supabase/supabase-js';

import { AccountError, type Accounts } from '../domain/accounts';

const RESET_URL = 'kicksfolio://reset-password';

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
	}: {
		readPicture: (address: string) => Promise<ArrayBuffer>;
		/** A client with a session of its own, that nobody else follows. */
		openClient: () => SupabaseClient;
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

		signUp: async ({ email, password, username, size, pictureUri }) => {
			if (await isTaken('email', email)) {
				throw new AccountError('emailTaken');
			}
			if (await isTaken('username', username)) {
				throw new AccountError('usernameTaken');
			}
			const { data, error } = await supabase.auth.signUp({
				email,
				password,
				options: { data: { username, sneaker_size: size } },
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
