import { eq, getTableColumns, sql } from 'drizzle-orm';
import { z } from 'zod';

import { type Database, violatedConstraint } from '../../database/database';
import { HttpError } from '../../http/errors';
import type { Route } from '../../http/route';
import { parse } from '../../http/validation';
import { profileSchema, usernameSchema } from './profile';
import { profiles, users } from './schema';

const { userId: _, ...profileColumns } = getTableColumns(profiles);

export function accountRoutes(database: Database): Route[] {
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
						profile: profileColumns,
					})
					.from(users)
					.leftJoin(profiles, eq(profiles.userId, users.id))
					.where(eq(users.id, account.id));
				res.json(me);
			},
		},
		{
			method: 'put',
			path: '/me/profile',
			access: 'account',
			handle: async (req, res, account) => {
				const profile = parse(profileSchema, req.body);
				try {
					await database
						.insert(profiles)
						.values({ userId: account.id, ...profile })
						.onConflictDoUpdate({
							target: profiles.userId,
							set: profile,
						});
				} catch (error) {
					if (
						violatedConstraint(error) === 'profiles_username_unique'
					) {
						throw new HttpError(
							'username_taken',
							'Someone already has this username.'
						);
					}
					throw error;
				}
				res.json(profile);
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
