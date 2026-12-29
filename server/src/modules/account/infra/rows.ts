import type { InferSelectModel } from 'drizzle-orm';

import type { Files } from '../../../kernel/files';
import type { profiles } from '../schema';

/** What everyone sees of a profile. */
export function toPublicProfile(
	profile: InferSelectModel<typeof profiles>,
	files: Files
) {
	return {
		id: profile.userId,
		username: profile.username,
		pictureUrl: profile.picturePath && files.urlOf(profile.picturePath),
		instagram: profile.isInstagramVisible
			? profile.instagramUsername
			: null,
	};
}
