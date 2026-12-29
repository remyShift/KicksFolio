import { z } from 'zod';

import type { Route } from '../../../../http/route';
import { parse } from '../../../../http/validation';
import type { Follows } from '../../domain/follows';
import { follow } from './follow';

// As the database writes it, so that two ids of the same person are equal.
const addressSchema = z.object({ collectorId: z.uuid().toLowerCase() });

export function followRoutes({
	follows,
	tellFollowed,
}: Parameters<typeof follow>[0] & { follows: Follows }): Route[] {
	const start = follow({ follows, tellFollowed });

	return [
		{
			method: 'put',
			path: '/follows/:collectorId',
			access: 'account',
			handle: async (req, res, account) => {
				const { collectorId } = parse(addressSchema, req.params);
				await start(account.id, collectorId);
				res.status(204).end();
			},
		},
		{
			method: 'delete',
			path: '/follows/:collectorId',
			access: 'account',
			handle: async (req, res, account) => {
				const { collectorId } = parse(addressSchema, req.params);
				await follows.remove(account.id, collectorId);
				res.status(204).end();
			},
		},
	];
}
