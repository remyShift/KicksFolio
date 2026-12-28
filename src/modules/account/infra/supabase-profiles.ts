import type { SupabaseClient, User } from '@supabase/supabase-js';

import { guessSizeUnit } from '@/kernel/shoe-size';

import { AccountError } from '../domain/accounts';
import type { Profiles } from '../domain/profiles';
import { toStoredSize } from './stored-size';

const DUPLICATE = '23505';

export function createSupabaseProfiles(supabase: SupabaseClient): Profiles {
	/** Without a session, the backend would answer that there is no profile. */
	const readUser = async (): Promise<User> => {
		const { data, error } = await supabase.auth.getSession();
		if (!data.session) throw error ?? new Error('No session');
		return data.session.user;
	};

	return {
		// `handle_new_user`, the trigger on `auth.users`, adds this row only when
		// the provider is 'email'. A Google or Apple account has none until
		// `create`: without a row, its sign up is not finished.
		mine: async (accountId) => {
			await readUser();
			const { data, error } = await supabase
				.from('users')
				.select(
					'email, username, sneaker_size, profile_picture, instagram_username, social_media_visibility'
				)
				.eq('id', accountId)
				.maybeSingle();
			if (error) throw error;
			return (
				data && {
					id: accountId,
					email: data.email,
					username: data.username,
					size: data.sneaker_size,
					sizeUnit: guessSizeUnit(data.sneaker_size),
					pictureUrl: data.profile_picture || null,
					instagram: data.instagram_username || null,
					isInstagramVisible: data.social_media_visibility ?? true,
				}
			);
		},

		create: async (accountId, { username, size, sizeUnit }) => {
			const { email, user_metadata: given } = await readUser();
			const { error } = await supabase.from('users').insert({
				id: accountId,
				email,
				username,
				sneaker_size: toStoredSize(size, sizeUnit),
				profile_picture: given.avatar_url ?? given.picture,
			});
			if (error?.code === DUPLICATE) {
				if (error.details.includes('(username)')) {
					throw new AccountError('usernameTaken');
				}
				if (error.details.includes('(email)')) {
					throw new AccountError('emailTaken');
				}
			}
			if (error) throw error;
		},
	};
}
