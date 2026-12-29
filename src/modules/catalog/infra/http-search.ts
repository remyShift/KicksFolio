import { type Server, ServerError } from '@/platform/server';

import {
	type FoundReference,
	type ReferenceSearch,
	SearchUnavailable,
} from '../domain/reference-search';

/** The source does not answer, or this account searched too much. */
const NO_SEARCH = ['search_unavailable', 'too_many_requests'];

export function createHttpSearch(server: Server): ReferenceSearch {
	async function searchBy(criterion: 'sku' | 'barcode', value: string) {
		try {
			return await server.call<FoundReference | null>(
				'GET',
				`/v1/references/search?${criterion}=${encodeURIComponent(value)}`
			);
		} catch (error) {
			const isUnavailable =
				error instanceof ServerError && NO_SEARCH.includes(error.code);
			throw isUnavailable ? new SearchUnavailable() : error;
		}
	}

	return {
		bySku: (sku) => searchBy('sku', sku),
		byBarcode: (barcode) => searchBy('barcode', barcode),
		isPaused: async () => {
			const answer = await server.call<{ isPaused: boolean }>(
				'GET',
				'/v1/references/search/pause'
			);
			return answer.isPaused;
		},
	};
}
