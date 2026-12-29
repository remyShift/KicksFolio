import { z } from 'zod';

import type { Route } from '../../../../http/route';
import { parse } from '../../../../http/validation';
import type { Profiles } from '../../domain/profiles';
import { USERNAME } from '../../domain/username';

const addressSchema = z.object({ username: z.string().regex(USERNAME) });

/** Called while the username is typed, before the account exists. */
export const checkUsernameRoute = (profiles: Profiles): Route => ({
	method: 'get',
	path: '/usernames/:username',
	access: 'public',
	limit: { calls: 30, seconds: 60 },
	handle: async (req, res) => {
		const { username } = parse(addressSchema, req.params);
		res.json({ isAvailable: !(await profiles.isTaken(username)) });
	},
});
