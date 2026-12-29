import type { Route } from '../../../../http/route';
import type { Items } from '../../domain/items';

export const listItemsRoute = (items: Items): Route => ({
	method: 'get',
	path: '/items',
	access: 'account',
	handle: async (_req, res, account) => {
		res.json(await items.list(account.id));
	},
});
