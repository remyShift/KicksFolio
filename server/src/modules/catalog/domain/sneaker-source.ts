import type { FoundReference } from '@/modules/catalog/domain/reference-search';

import { BusinessError } from '../../../kernel/business-error';

/** `barcodes` are those of every size, as the source writes them. */
export type SourcedReference = FoundReference & { barcodes: string[] };

export type Wanted = { sku: string } | { barcode: string };

/** What a source answers in one call, however many sneakers are wanted. */
export type SneakerCalls = {
	/** One answer for each, in the same order, null when nothing matches. */
	find(wanted: Wanted[]): Promise<(SourcedReference | null)[]>;
	/** What looks like this name, the closest first. */
	byName(name: string): Promise<FoundReference[]>;
};

/** Who knows the sneakers that are not in the catalogue yet. */
export type SneakerSource = {
	/** For a model whose last price is too old. Nobody waits for the new one. */
	refreshPrice(sku: string): Promise<void>;
	/** Both give null when nothing matches. */
	bySku(sku: string): Promise<SourcedReference | null>;
	byBarcode(barcode: string): Promise<SourcedReference | null>;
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

/** No more search until the plan of the source gives some again. */
export function searchesUsedUp() {
	return new BusinessError(
		'searches_used_up',
		'No more search for now. Try again later.'
	);
}
