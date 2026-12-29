import type { Route } from '../../../../http/route';
import type { Collectors } from '../../domain/collectors';

export const listFollowedRoute = (collectors: Collectors): Route => ({
	method: 'get',
	path: '/follows',
	access: 'account',
	handle: async (_req, res, account) => {
		res.json(await collectors.followedBy(account.id));
	},
});
