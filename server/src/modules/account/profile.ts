import { z } from 'zod';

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
