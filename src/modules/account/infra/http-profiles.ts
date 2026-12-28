import type { Server } from '@/platform/server';

import type { Profile, Profiles } from '../domain/profiles';
import { refuse } from './http-accounts';

type Me = {
	id: string;
	email: string;
	providerPictureUrl: string | null;
	profile:
		| (Pick<
				Profile,
				| 'username'
				| 'size'
				| 'sizeUnit'
				| 'pictureUrl'
				| 'isInstagramVisible'
		  > & { instagramUsername: string | null })
		| null;
};

/** The account is always the one of the session. */
export function createHttpProfiles(
	server: Server,
	readPicture: (address: string) => Promise<ArrayBuffer>
): Profiles {
	const readMe = () => server.call<Me>('GET', '/v1/me');

	const takeProviderPicture = async () => {
		const { providerPictureUrl } = await readMe();
		if (!providerPictureUrl) return;
		const picture = await readPicture(providerPictureUrl);
		await server.call('PUT', '/v1/me/picture', picture);
	};

	return {
		mine: async () => {
			const { id, email, profile } = await readMe();
			if (!profile) return null;
			const { instagramUsername, ...rest } = profile;
			return { id, email, instagram: instagramUsername, ...rest };
		},

		create: async (_accountId, { username, size, sizeUnit }) => {
			await server
				.call('PUT', '/v1/me/profile', {
					username,
					size,
					sizeUnit,
					instagramUsername: null,
					isInstagramVisible: true,
				})
				.catch(refuse);
			// The profile is complete without it.
			await takeProviderPicture().catch(() => {});
		},

		change: async (_accountId, { pictureUri, ...changes }) => {
			// First, so that a refused picture changes nothing.
			if (pictureUri) {
				const picture = await readPicture(pictureUri);
				await server.call('PUT', '/v1/me/picture', picture);
			}
			if (Object.keys(changes).length > 0) {
				const { profile } = await readMe();
				if (!profile) throw new Error('No profile to change');
				const { instagram = profile.instagramUsername, ...others } =
					changes;
				// The server replaces the whole profile.
				await server
					.call('PUT', '/v1/me/profile', {
						...profile,
						...others,
						instagramUsername: instagram,
					})
					.catch(refuse);
			}
		},

		remove: async () => {
			await server.call('POST', '/api/auth/delete-user', {});
		},
	};
}
