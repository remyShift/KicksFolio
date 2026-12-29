import type { Reference } from '@/modules/catalog/domain/reference';
import type { FoundReference } from '@/modules/catalog/domain/reference-search';

import { BusinessError } from '../../../../kernel/business-error';
import { isRecent } from '../../domain/price';
import { type References, toNewReference } from '../../domain/references';
import type { MaySearch } from '../../domain/search-quota';
import type { SneakerSource } from '../../domain/sneaker-source';

type Search = { sku: string } | { barcode: string };

type Ports = {
	references: References;
	source: SneakerSource;
	maySearch: MaySearch;
};

/**
 * Looks in the catalogue, then asks the source, whose answer joins the catalogue. It is the
 * only way a SKU or an outside picture gets in: the app then adds an item by its SKU.
 */
export function searchReference({ references, source, maySearch }: Ports) {
	/** The last price known, asked again when it is too old. Never stops the search. */
	async function valueOf(
		accountId: string,
		{ sku }: Reference
	): Promise<number | null> {
		if (!sku) return null;
		const last = await references.priceOf(sku);
		if (last && isRecent(last)) return last.value;

		const value = last?.value ?? null;
		if (!(await maySearch(accountId))) return value;
		try {
			const answer = await source.bySku(sku);
			const latest = answer?.estimatedValue ?? value;
			await references.keepPrice(sku, latest);
			if (answer) await references.keepBarcodes(sku, answer.barcodes);
			return latest;
		} catch (error) {
			// The source already logs its own.
			if (error instanceof BusinessError) return value;
			throw error;
		}
	}

	return async (
		accountId: string,
		search: Search
	): Promise<FoundReference | null> => {
		const known =
			'sku' in search
				? await references.bySku(search.sku)
				: await references.byBarcode(search.barcode);
		if (known) {
			const { id: _id, ...reference } = known;
			return {
				...reference,
				estimatedValue: await valueOf(accountId, known),
			};
		}

		if (!(await maySearch(accountId))) {
			throw new BusinessError(
				'limit_reached',
				'Too many new references today. Try again tomorrow.'
			);
		}
		const answer =
			'sku' in search
				? await source.bySku(search.sku)
				: await source.byBarcode(search.barcode);
		if (!answer) return null;

		const { barcodes, ...found } = answer;
		const added = toNewReference(found);
		if (added) {
			await references.add(added);
			// The next scan of any size of this model then costs nothing.
			await references.keepBarcodes(added.sku, [
				...barcodes,
				...('barcode' in search ? [search.barcode] : []),
			]);
			await references.keepPrice(added.sku, found.estimatedValue);
		}
		return found;
	};
}
