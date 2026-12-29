import { z } from 'zod';

import { isSku, normalizeSku } from '@/modules/catalog/domain/reference-search';

import type { Route } from '../../../../http/route';
import { parse } from '../../../../http/validation';
import type { SneakerSource } from '../../domain/sneaker-source';
import { searchReference } from './search-reference';

// Both end up in a query to the source: nothing that could change its meaning.
const searchSchema = z.union([
	z.strictObject({
		sku: z.string().transform(normalizeSku).refine(isSku),
	}),
	z.strictObject({ barcode: z.string().regex(/^\d{8,14}$/) }),
]);

export function searchReferenceRoute(
	ports: Parameters<typeof searchReference>[0]
): Route {
	const search = searchReference(ports);

	return {
		// The answer is null when nothing matches.
		method: 'get',
		path: '/references/search',
		access: 'account',
		limit: { calls: 60, seconds: 3600 },
		handle: async (req, res, account) => {
			res.json(await search(account.id, parse(searchSchema, req.query)));
		},
	};
}

/** Tells the app whether to offer a search at all. */
export function searchPauseRoute(
	source: Pick<SneakerSource, 'isPaused'>
): Route {
	return {
		method: 'get',
		path: '/references/search/pause',
		access: 'account',
		handle: async (_req, res) => {
			res.json({ isPaused: await source.isPaused() });
		},
	};
}
