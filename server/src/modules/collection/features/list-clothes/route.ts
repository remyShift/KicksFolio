import type { Route } from '../../../../http/route';
import type { Clothes } from '../../domain/clothes';

export const listClothesRoute = (clothes: Clothes): Route => ({
	method: 'get',
	path: '/clothes',
	access: 'account',
	handle: async (_req, res, account) => {
		res.json(await clothes.list(account.id));
	},
});
