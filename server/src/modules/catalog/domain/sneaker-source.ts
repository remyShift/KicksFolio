import type { FoundReference } from '@/modules/catalog/domain/reference-search';

import { BusinessError } from '../../../kernel/business-error';

/** `barcodes` are those of every size, as the source writes them. */
export type SourcedReference = FoundReference & { barcodes: string[] };

/** Who knows the sneakers that are not in the catalogue yet. */
export type SneakerSource = {
	/** Both give null when nothing matches. */
	bySku(sku: string): Promise<SourcedReference | null>;
	byBarcode(barcode: string): Promise<SourcedReference | null>;
	/** What looks like this name, the closest first. */
	byName(name: string): Promise<FoundReference[]>;
	/** Whether it surely cannot answer for now. Costs nothing. */
	isPaused(): Promise<boolean>;
};

/** What a source throws when it cannot answer. */
export function searchUnavailable() {
	return new BusinessError(
		'search_unavailable',
		'The search does not answer. Try again later.'
	);
}

/** No more search until the plan of the source gives some again. */
export function searchesUsedUp() {
	return new BusinessError(
		'searches_used_up',
		'No more search for now. Try again later.'
	);
}
