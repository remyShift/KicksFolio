import { eq, type InferSelectModel, sql } from 'drizzle-orm';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';

import { type Database, violatedConstraint } from '../../database/database';
import { receivePicture } from '../../http/picture';
import type { Route } from '../../http/route';
import { parse } from '../../http/validation';
import { BusinessError } from '../../kernel/business-error';
import { type Files, forgetFiles } from '../../kernel/files';
import { profileSchema, usernameSchema } from './profile';
import { profiles, users } from './schema';

type ProfileRow = InferSelectModel<typeof profiles>;

function toProfile(
	{ userId: _, picturePath, ...profile }: ProfileRow,
	files: Files
) {
	return {
		...profile,
		pictureUrl: picturePath && files.urlOf(picturePath),
	};
}

export function accountRoutes({
	database,
	files,
}: {
	database: Database;
	files: Files;
}): Route[] {
	/** Null removes the picture. The profile must exist. */
	async function changePicture(accountId: string, path: string | null) {
		const previous = await database.transaction(async (transaction) => {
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
		});
		if (previous) await forgetFiles(files, [previous]);
	}

	return [
		{
			method: 'get',
			path: '/me',
			access: 'account',
			handle: async (_req, res, account) => {
				const [me] = await database
					.select({
						id: users.id,
						email: users.email,
						providerPictureUrl: users.image,
						profile: profiles,
					})
					.from(users)
					.leftJoin(profiles, eq(profiles.userId, users.id))
					.where(eq(users.id, account.id));
				res.json({
					...me,
					profile: me?.profile && toProfile(me.profile, files),
				});
			},
		},
		{
			method: 'put',
			path: '/me/profile',
			access: 'account',
			handle: async (req, res, account) => {
				const profile = parse(profileSchema, req.body);
				try {
					const [saved] = await database
						.insert(profiles)
						.values({ userId: account.id, ...profile })
						.onConflictDoUpdate({
							target: profiles.userId,
							set: profile,
						})
						.returning();
					res.json(toProfile(saved!, files));
				} catch (error) {
					if (
						violatedConstraint(error) === 'profiles_username_unique'
					) {
						throw new BusinessError(
							'username_taken',
							'Someone already has this username.'
						);
					}
					throw error;
				}
			},
		},
		{
			method: 'put',
			path: '/me/picture',
			access: 'account',
			limit: { calls: 30, seconds: 3600 },
			handle: async (req, res, account) => {
				const { content, extension } = await receivePicture(req, res);
				// A new name each time: the phones keep the old picture under the old one.
				const path = `profiles/${randomUUID()}.${extension}`;
				await files.save(path, content);
				try {
					await changePicture(account.id, path);
				} catch (error) {
					await forgetFiles(files, [path]);
					throw error;
				}
				res.json({ pictureUrl: files.urlOf(path) });
			},
		},
		{
			method: 'delete',
			path: '/me/picture',
			access: 'account',
			handle: async (_req, res, account) => {
				await changePicture(account.id, null);
				res.status(204).end();
			},
		},
		{
			// Called while the username is typed, before the account exists.
			method: 'get',
			path: '/usernames/:username',
			access: 'public',
			limit: { calls: 30, seconds: 60 },
			handle: async (req, res) => {
				const { username } = parse(
					z.object({ username: usernameSchema }),
					req.params
				);
				const taken = await database.$count(
					profiles,
					eq(sql`lower(${profiles.username})`, username.toLowerCase())
				);
				res.json({ isAvailable: taken === 0 });
			},
		},
	];
}
