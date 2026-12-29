import type { InferSelectModel } from 'drizzle-orm';
import { z } from 'zod';

import type { Files } from '../../kernel/files';
import type { profiles } from './schema';

export const usernameSchema = z.string().regex(/^[A-Za-z0-9_]{3,12}$/);
const instagramUsername = z.string().regex(/^[A-Za-z0-9_.]{1,30}$/);

export const profileSchema = z
	.object({
		username: usernameSchema,
		size: z.number().multipleOf(0.5),
		sizeUnit: z.enum(['EU', 'US']),
		instagramUsername: instagramUsername.nullable(),
		isInstagramVisible: z.boolean(),
	})
	.refine(
		({ size, sizeUnit }) =>
			sizeUnit === 'EU'
				? size >= 35 && size <= 50
				: size >= 3 && size <= 17,
		{ path: ['size'], message: 'This size does not exist.' }
	);

export type Profile = z.infer<typeof profileSchema>;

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
