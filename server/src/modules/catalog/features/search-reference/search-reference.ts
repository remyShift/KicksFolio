import type { FoundReference } from '@/modules/catalog/domain/reference-search';

import { BusinessError } from '../../../../kernel/business-error';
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
	return async (
		accountId: string,
		search: Search
	): Promise<FoundReference | null> => {
		if ('sku' in search) {
			const known = await references.bySku(search.sku);
			if (known) {
				const { id: _id, ...reference } = known;
				return { ...reference, estimatedValue: null };
			}
		}

		if (!(await maySearch(accountId))) {
			throw new BusinessError(
				'limit_reached',
				'Too many new references today. Try again tomorrow.'
			);
		}
		const found =
			'sku' in search
				? await source.bySku(search.sku)
				: await source.byBarcode(search.barcode);
		const added = found && toNewReference(found);
		if (added) await references.add(added);
		return found;
	};
}
