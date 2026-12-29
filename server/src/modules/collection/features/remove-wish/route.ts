import { z } from 'zod';

import type { Route } from '../../../../http/route';
import { parse } from '../../../../http/validation';
import type { Wishes } from '../../domain/wishes';

const addressSchema = z.object({ referenceId: z.uuid() });

export const removeWishRoute = (wishes: Wishes): Route => ({
	method: 'delete',
	path: '/wishes/:referenceId',
	access: 'account',
	handle: async (req, res, account) => {
		const { referenceId } = parse(addressSchema, req.params);
		await wishes.remove(account.id, referenceId);
		res.status(204).end();
	},
});
