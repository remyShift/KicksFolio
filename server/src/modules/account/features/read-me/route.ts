import type { Route } from '../../../../http/route';
import type { Profiles } from '../../domain/profiles';

export const readMeRoute = (profiles: Profiles): Route => ({
	method: 'get',
	path: '/me',
	access: 'account',
	handle: async (_req, res, account) => {
		res.json(await profiles.me(account.id));
	},
});
