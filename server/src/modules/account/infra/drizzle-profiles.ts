import { eq, type InferSelectModel, sql } from 'drizzle-orm';

import { type Database, violatedConstraint } from '../../../database/database';
import { BusinessError } from '../../../kernel/business-error';
import type { Files } from '../../../kernel/files';
import type { Profile, Profiles } from '../domain/profiles';
import { profiles, users } from './schema';

export function createDrizzleProfiles({
	database,
	files,
}: {
	database: Database;
	files: Files;
}): Profiles {
	const toProfile = ({
		userId: _,
		picturePath,
		...profile
	}: InferSelectModel<typeof profiles>): Profile => ({
		...profile,
		pictureUrl: picturePath && files.urlOf(picturePath),
	});

	return {
		async me(accountId) {
			const [me] = await database
				.select({
					id: users.id,
					email: users.email,
					providerPictureUrl: users.image,
					profile: profiles,
				})
				.from(users)
				.leftJoin(profiles, eq(profiles.userId, users.id))
				.where(eq(users.id, accountId));
			return me
				? { ...me, profile: me.profile && toProfile(me.profile) }
				: null;
		},

		async save(accountId, profile) {
			try {
				const [saved] = await database
					.insert(profiles)
					.values({ userId: accountId, ...profile })
					.onConflictDoUpdate({
						target: profiles.userId,
						set: profile,
					})
					.returning();
				return toProfile(saved!);
			} catch (error) {
				if (violatedConstraint(error) === 'profiles_username_unique') {
					throw new BusinessError(
						'username_taken',
						'Someone already has this username.'
					);
				}
				throw error;
			}
		},

		async isTaken(username) {
			const count = await database.$count(
				profiles,
				eq(sql`lower(${profiles.username})`, username.toLowerCase())
			);
			return count > 0;
		},

		async pictureOf(accountId) {
			const [profile] = await database
				.select({ path: profiles.picturePath })
				.from(profiles)
				.where(eq(profiles.userId, accountId));
			return profile?.path ?? null;
		},

		changePicture: (accountId, path) =>
			database.transaction(async (transaction) => {
				const [profile] = await transaction
					.select({ path: profiles.picturePath })
					.from(profiles)
					.where(eq(profiles.userId, accountId))
					.for('update');
				if (!profile) {
					throw new BusinessError(
						'not_found',
						'Choose a username first.'
					);
				}
				await transaction
					.update(profiles)
					.set({ picturePath: path })
					.where(eq(profiles.userId, accountId));
				return profile.path;
			}),
	};
}
