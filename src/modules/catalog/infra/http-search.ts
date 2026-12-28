import type { Server } from '@/platform/server';

import type {
	FoundReference,
	ReferenceSearch,
} from '../domain/reference-search';

export function createHttpSearch(server: Server): ReferenceSearch {
	const searchBy = (criterion: 'sku' | 'barcode', value: string) =>
		server.call<FoundReference | null>(
			'GET',
			`/v1/references/search?${criterion}=${encodeURIComponent(value)}`
		);

	return {
		bySku: (sku) => searchBy('sku', sku),
		byBarcode: (barcode) => searchBy('barcode', barcode),
	};
}
