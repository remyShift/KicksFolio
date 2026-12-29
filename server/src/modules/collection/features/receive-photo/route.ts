import { receivePicture } from '../../../../http/picture';
import type { Route } from '../../../../http/route';
import { receivePhoto } from './receive-photo';

export function receivePhotoRoute(
	ports: Parameters<typeof receivePhoto>[0]
): Route {
	const receive = receivePhoto(ports);

	return {
		// Before the item, which then names its photos.
		method: 'post',
		path: '/photos',
		access: 'account',
		limit: { calls: 200, seconds: 3600 },
		handle: async (req, res, account) => {
			const picture = await receivePicture(req, res);
			res.status(201).json(await receive(account.id, picture));
		},
	};
}
