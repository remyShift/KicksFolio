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
): Omit<Profiles, 'change' | 'remove'> {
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
					isInstagramVisible: false,
				})
				.catch(refuse);
			// The profile is complete without it.
			await takeProviderPicture().catch(() => {});
		},
	};
}
