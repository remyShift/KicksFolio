import type { Reference } from '@/modules/catalog/domain/reference';
import type { FoundReference } from '@/modules/catalog/domain/reference-search';

import { BusinessError } from '../../../../kernel/business-error';
import { freshPrice, noAnswer } from '../../domain/price';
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
	/** Only a model without any price waits for the source. Never stops the search. */
	async function currentPrice(
		accountId: string,
		{ sku }: Reference
	): Promise<number | null> {
		if (!sku) return null;
		const last = await references.priceOf(sku);
		const isRecent = last !== null && last.askAgainAt > new Date();
		if (last?.value != null) {
			if (!isRecent) await source.refreshPrice(sku);
			return last.value;
		}
		if (isRecent || !(await maySearch(accountId))) return null;
		return askPrice(sku);
	}

	/** Null when the source gives none, or does not answer. */
	async function askPrice(sku: string): Promise<number | null> {
		try {
			const answer = await source.bySku(sku);
			await references.keepPrice(
				sku,
				freshPrice(answer?.estimatedValue ?? null)
			);
			if (answer) await references.keepBarcodes(sku, answer.barcodes);
			return answer?.estimatedValue ?? null;
		} catch (error) {
			// The source already logs its own.
			if (!(error instanceof BusinessError)) throw error;
			await references.keepPrice(sku, noAnswer());
			return null;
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
				estimatedValue: await currentPrice(accountId, known),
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
			await references.keepPrice(
				added.sku,
				freshPrice(found.estimatedValue)
			);
		}
		return found;
	};
}
