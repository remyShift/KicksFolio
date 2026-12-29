import { type Server, ServerError } from '@/platform/server';

import type { SharedCollection } from '../domain/shared-collection';
import type { SharedCollections } from '../domain/shared-collections';

/** `pageUrl` is the address that opens a link, in the app or in a browser. */
export function createHttpSharedCollections(
	server: Server,
	pageUrl: string
): SharedCollections {
	return {
		async share(_accountId, filters, lifetime) {
			const { token } = await server.call<{ token: string }>(
				'POST',
				'/v1/share-links',
				{ ...filters, lifetime }
			);
			return `${pageUrl}?token=${token}`;
		},
		async open(token) {
			try {
				return await server.call<SharedCollection>(
					'GET',
					`/v1/share-links/${encodeURIComponent(token)}`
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
	};
}
