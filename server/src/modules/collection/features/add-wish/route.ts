import { z } from 'zod';

import type { Route } from '../../../../http/route';
import { parse } from '../../../../http/validation';
import { addWish } from './add-wish';

const addressSchema = z.object({ referenceId: z.uuid() });

export function addWishRoute(ports: Parameters<typeof addWish>[0]): Route {
	const add = addWish(ports);

	return {
		method: 'put',
		path: '/wishes/:referenceId',
		access: 'account',
		handle: async (req, res, account) => {
			const { referenceId } = parse(addressSchema, req.params);
			await add(account.id, referenceId);
			res.status(204).end();
		},
	};
}
