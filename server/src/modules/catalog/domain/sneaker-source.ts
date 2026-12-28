import type { FoundReference } from '@/modules/catalog/domain/reference-search';

import { BusinessError } from '../../../kernel/business-error';

/** Who knows the sneakers that are not in the catalogue yet. */
export type SneakerSource = {
	/** Both give null when nothing matches. */
	bySku(sku: string): Promise<FoundReference | null>;
	byBarcode(barcode: string): Promise<FoundReference | null>;
	/** What looks like this name, the closest first. */
	byName(name: string): Promise<FoundReference[]>;
};

/** What a source throws when it cannot answer. */
export function searchUnavailable() {
	return new BusinessError(
		'search_unavailable',
		'The search does not answer. Try again later.'
	);
}
