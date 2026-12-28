import type { SupabaseClient, User } from '@supabase/supabase-js';

import { guessSizeUnit } from '@/kernel/shoe-size';

import { AccountError } from '../domain/accounts';
import type { NewProfile, Profiles } from '../domain/profiles';
import { profilePictures } from './profile-picture';
import { toStoredSize } from './stored-size';

const DUPLICATE = '23505';
const BUCKETS = ['sneakers', 'profiles'];
const MOST_FILES = 1000;

type WriteError = { code: string; details: string } | null;

function check({ error }: { error: WriteError }) {
	if (error?.code === DUPLICATE) {
		if (error.details.includes('(username)')) {
			throw new AccountError('usernameTaken');
		}
		if (error.details.includes('(email)')) {
			throw new AccountError('emailTaken');
		}
	}
	if (error) throw error;
}

const sizeColumn = ({ size, sizeUnit }: Partial<NewProfile>) =>
	size && sizeUnit ? toStoredSize(size, sizeUnit) : undefined;

export function createSupabaseProfiles(
	supabase: SupabaseClient,
	readPicture: (address: string) => Promise<ArrayBuffer>
): Profiles {
	const pictures = profilePictures(supabase, readPicture);

	/** Without a session, the backend would answer that there is no profile. */
	const readUser = async (): Promise<User> => {
		const { data, error } = await supabase.auth.getSession();
		if (!data.session) throw error ?? new Error('No session');
		return data.session.user;
	};

	const readMine = async (accountId: string) => {
		await readUser();
		const { data, error } = await supabase
			.from('users')
			.select(
				'email, username, sneaker_size, profile_picture, instagram_username, social_media_visibility'
			)
			.eq('id', accountId)
			.maybeSingle();
		if (error) throw error;
		return data;
	};

	/** A folder comes without an id. */
	const pathsIn = async (
		bucket: string,
		folder: string
	): Promise<string[]> => {
		const { data, error } = await supabase.storage
			.from(bucket)
			.list(folder, { limit: MOST_FILES });
		if (error) throw error;
		const paths = await Promise.all(
			data.map(({ id, name }) =>
				id
					? [`${folder}/${name}`]
					: pathsIn(bucket, `${folder}/${name}`)
			)
		);
		return paths.flat();
	};

	const removeFiles = async (bucket: string, paths: string[]) => {
		// The storage takes no more at once.
		for (let start = 0; start < paths.length; start += MOST_FILES) {
			const { error } = await supabase.storage
				.from(bucket)
				.remove(paths.slice(start, start + MOST_FILES));
			if (error) throw error;
		}
	};

	return {
		// `handle_new_user`, the trigger on `auth.users`, adds this row only when
		// the provider is 'email'. A Google or Apple account has none until
		// `create`: without a row, its sign up is not finished.
		mine: async (accountId) => {
			const data = await readMine(accountId);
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

		create: async (accountId, { username, ...size }) => {
			const { email, user_metadata: given } = await readUser();
			check(
				await supabase.from('users').insert({
					id: accountId,
					email,
					username,
					sneaker_size: sizeColumn(size),
					profile_picture: given.avatar_url ?? given.picture,
				})
			);
		},

		change: async (accountId, { pictureUri, ...changes }) => {
			const before = pictureUri ? await readMine(accountId) : null;
			const pictureUrl =
				pictureUri && (await pictures.save(accountId, pictureUri));
			check(
				await supabase
					.from('users')
					.update({
						username: changes.username,
						sneaker_size: sizeColumn(changes),
						instagram_username: changes.instagram,
						social_media_visibility: changes.isInstagramVisible,
						profile_picture: pictureUrl,
					})
					.eq('id', accountId)
			);
			// The profile is changed, even if the old picture stays behind.
			await pictures
				.remove(accountId, before?.profile_picture)
				.catch(() => {});
		},

		remove: async (accountId) => {
			const files: [bucket: string, paths: string[]][] = [];
			for (const bucket of BUCKETS) {
				files.push([bucket, await pathsIn(bucket, accountId)]);
			}
			check(await supabase.from('users').delete().eq('id', accountId));
			// A refused delete answers like one that worked.
			if (await readMine(accountId)) {
				throw new Error('The profile was not deleted');
			}
			check(
				await supabase.rpc('delete_user_account', {
					user_id: accountId,
				})
			);
			// Last, so that an account that stays keeps its pictures. The account is
			// gone, even if some are left behind.
			for (const [bucket, paths] of files) {
				await removeFiles(bucket, paths).catch(() => {});
			}
			await supabase.auth.signOut();
		},
	};
}
