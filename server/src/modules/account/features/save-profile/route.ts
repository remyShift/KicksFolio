import { z } from 'zod';

import type { Route } from '../../../../http/route';
import { parse } from '../../../../http/validation';
import type { Profiles } from '../../domain/profiles';
import { USERNAME } from '../../domain/username';

const instagramUsername = z.string().regex(/^[A-Za-z0-9_.]{1,30}$/);

const profileSchema = z
	.object({
		username: z.string().regex(USERNAME),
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

export const saveProfileRoute = (profiles: Profiles): Route => ({
	method: 'put',
	path: '/me/profile',
	access: 'account',
	handle: async (req, res, account) => {
		const profile = parse(profileSchema, req.body);
		res.json(await profiles.save(account.id, profile));
	},
});
