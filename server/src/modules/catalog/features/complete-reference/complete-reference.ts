import { BusinessError } from '../../../../kernel/business-error';
import { nameToSearch, surelyTheSame } from '../../domain/missing-picture';
import { freshPrice } from '../../domain/price';
import type { References } from '../../domain/references';
import type { MaySearch } from '../../domain/search-quota';
import type { SneakerSource } from '../../domain/sneaker-source';

type Ports = {
	references: References;
	source: SneakerSource;
	maySearch: MaySearch;
};

/** Never throws: when it fails, the reference stays as it is. */
export type CompleteReference = (
	accountId: string,
	referenceId: string
) => Promise<void>;

/**
 * Looks for the picture of a reference that has none, such as one described by hand. Asks
 * the source once for each reference.
 */
export function completeReference({
	references,
	source,
	maySearch,
}: Ports): CompleteReference {
	async function complete(accountId: string, referenceId: string) {
		const reference = await references.claimPictureSearch(referenceId);
		if (!reference) return;

		try {
			if (!(await maySearch(accountId))) {
				throw new BusinessError(
					'limit_reached',
					'No more search today.'
				);
			}
			const sourced = reference.sku
				? await source.bySku(reference.sku)
				: null;
			const found = reference.sku
				? sourced
				: surelyTheSame(
						reference,
						await source.byName(nameToSearch(reference))
					);
			if (!found) return;

			const isFree =
				found.sku !== null && !(await references.bySku(found.sku));
			await references.complete(referenceId, {
				imageUrl: found.imageUrl,
				description: reference.description ?? found.description,
				sku: reference.sku ?? (isFree ? found.sku : null),
			});
			if (reference.sku && sourced) {
				await references.keepBarcodes(reference.sku, sourced.barcodes);
				await references.keepPrice(
					reference.sku,
					freshPrice(sourced.estimatedValue)
				);
			}
		} catch (error) {
			// Nobody knows yet: the next wish asks again.
			await references.releasePictureSearch(referenceId);
			throw error;
		}
	}

	return async (accountId, referenceId) => {
		try {
			await complete(accountId, referenceId);
		} catch (error) {
			// The source already logs its own.
			if (!(error instanceof BusinessError)) console.error(error);
		}
	};
}
