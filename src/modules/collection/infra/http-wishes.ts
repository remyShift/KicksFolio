import type { Server } from '@/platform/server';

import type { Wish } from '../domain/wish';
import type { WishRepository } from '../domain/wish-repository';

/** The server knows the account from the session, so the `accountId` received here is not sent. */
export function createHttpWishes(server: Server): WishRepository {
	return {
		list: () => server.call<Wish[]>('GET', '/v1/wishes'),
		add: (_accountId, referenceId) =>
			server.call('PUT', `/v1/wishes/${referenceId}`),
		remove: (_accountId, referenceId) =>
			server.call('DELETE', `/v1/wishes/${referenceId}`),
	};
}
