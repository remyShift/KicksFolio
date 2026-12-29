import type { InferSelectModel } from 'drizzle-orm';

import type { Files } from '../../../kernel/files';
import { toPublicProfile } from '../domain/public-profile';
import type { profiles } from './schema';

/** A profile, as everyone but its owner reads it. */
export const readPublicProfile = (
	{ userId, picturePath, ...profile }: InferSelectModel<typeof profiles>,
	files: Files
) =>
	toPublicProfile({
		...profile,
		id: userId,
		pictureUrl: picturePath && files.urlOf(picturePath),
	});
