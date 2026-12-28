import { type Server, ServerError } from '@/platform/server';

import type { Collector, VisitedItem } from '../domain/collector';
import type { CollectorPage } from '../domain/collector-search';
import type { Collectors } from '../domain/collectors';
import type { FollowedCollector } from '../domain/feed';

/** The server knows the account from the session, so the `accountId` received here is not sent. */
export function createHttpCollectors(server: Server): Collectors {
	return {
		search: (_accountId, text, page) =>
			server.call<CollectorPage>(
				'GET',
				`/v1/collectors?search=${encodeURIComponent(text)}&page=${page}`
			),
		async find(_accountId, collectorId) {
			try {
				return await server.call<Collector>(
					'GET',
					`/v1/collectors/${collectorId}`
				);
			} catch (error) {
				if (
					error instanceof ServerError &&
					error.code === 'not_found'
				) {
					return null;
				}
				throw error;
			}
		},
		itemsOf: (collectorId) =>
			server.call<VisitedItem[]>(
				'GET',
				`/v1/collectors/${collectorId}/items`
			),
		followedBy: () =>
			server.call<FollowedCollector[]>('GET', '/v1/follows'),
		follow: (_accountId, collectorId) =>
			server.call('PUT', `/v1/follows/${collectorId}`),
		unfollow: (_accountId, collectorId) =>
			server.call('DELETE', `/v1/follows/${collectorId}`),
	};
}
