import type { Route } from '../../../../http/route';
import type { Wishes } from '../../domain/wishes';

export const listWishesRoute = (wishes: Wishes): Route => ({
	method: 'get',
	path: '/wishes',
	access: 'account',
	handle: async (_req, res, account) => {
		res.json(await wishes.list(account.id));
	},
});
