import { receivePicture } from '../../../../http/picture';
import type { Route } from '../../../../http/route';
import { changePicture } from './change-picture';

export function changePictureRoutes(
	ports: Parameters<typeof changePicture>[0]
): Route[] {
	const change = changePicture(ports);

	return [
		{
			method: 'put',
			path: '/me/picture',
			access: 'account',
			limit: { calls: 30, seconds: 3600 },
			handle: async (req, res, account) => {
				const picture = await receivePicture(req, res);
				res.json({ pictureUrl: await change(account.id, picture) });
			},
		},
		{
			method: 'delete',
			path: '/me/picture',
			access: 'account',
			handle: async (_req, res, account) => {
				await change(account.id, null);
				res.status(204).end();
			},
		},
	];
}
