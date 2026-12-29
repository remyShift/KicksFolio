import { eq } from 'drizzle-orm';

import { type Database, violatedConstraint } from '../../../database/database';
import { BusinessError } from '../../../kernel/business-error';
import type { Files } from '../../../kernel/files';
import { readPublicProfile } from '../../account/infra/rows';
import { profiles } from '../../account/infra/schema';
import type { ShareLinks } from '../domain/share-links';
import { shareLinks } from './schema';

export function createDrizzleShareLinks({
	database,
	files,
}: {
	database: Database;
	files: Files;
}): ShareLinks {
	return {
		async add(link) {
			try {
				await database.insert(shareLinks).values(link);
			} catch (error) {
				if (
					violatedConstraint(error) ===
					'share_links_owner_id_profiles_user_id_fk'
				) {
					throw new BusinessError(
						'not_found',
						'Choose a username first.'
					);
				}
				throw error;
			}
		},

		async find(token) {
			const [link] = await database
				.select({
					filters: shareLinks.filters,
					expiresAt: shareLinks.expiresAt,
					owner: profiles,
				})
				.from(shareLinks)
				.innerJoin(profiles, eq(profiles.userId, shareLinks.ownerId))
				.where(eq(shareLinks.token, token));
			return link
				? {
						owner: readPublicProfile(link.owner, files),
						filters: link.filters,
						expiresAt: link.expiresAt,
					}
				: null;
		},
	};
}
