import {
	expiryOf,
	type LinkLifetime,
} from '@/modules/sharing/domain/link-lifetime';
import type { ShareFilters } from '@/modules/sharing/domain/shared-collection';

import type { ShareLinks } from '../../domain/share-links';

/** The only protection of a link: nobody can guess it. */
const newToken = () =>
	Buffer.from(crypto.getRandomValues(new Uint8Array(16))).toString(
		'base64url'
	);

/** Gives the token of a new link. */
export const createLink =
	(links: Pick<ShareLinks, 'add'>, now = () => new Date()) =>
	async (ownerId: string, filters: ShareFilters, lifetime: LinkLifetime) => {
		const token = newToken();
		await links.add({
			token,
			ownerId,
			filters,
			expiresAt: expiryOf(lifetime, now()),
		});
		return token;
	};
