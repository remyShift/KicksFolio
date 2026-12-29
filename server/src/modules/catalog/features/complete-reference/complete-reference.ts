import { BusinessError } from '../../../../kernel/business-error';
import { nameToSearch, surelyTheSame } from '../../domain/missing-picture';
import { freshPrice } from '../../domain/price';
import type { References } from '../../domain/references';
import type { MaySearch } from '../../domain/search-quota';
import type {
	SneakerSource,
	SourcedReference,
} from '../../domain/sneaker-source';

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
	/** A search by name gives neither the description, nor the price, nor the barcodes. */
	async function readWhole(
		accountId: string,
		sku: string
	): Promise<SourcedReference | null> {
		try {
			return (await maySearch(accountId))
				? await source.bySku(sku)
				: null;
		} catch (error) {
			// The picture is already found. The source logs its own failures.
			if (!(error instanceof BusinessError)) console.error(error);
			return null;
		}
	}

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
			const bySku = reference.sku
				? await source.bySku(reference.sku)
				: null;
			const found = reference.sku
				? bySku
				: surelyTheSame(
						reference,
						await source.byName(nameToSearch(reference))
					);
			if (!found) return;

			const known =
				found.sku !== null ? await references.bySku(found.sku) : null;
			const sku = reference.sku ?? (known ? null : found.sku);
			const description =
				reference.description ??
				known?.description ??
				found.description;
			const sourced =
				bySku ??
				(sku && !description ? await readWhole(accountId, sku) : null);

			await references.complete(referenceId, {
				imageUrl: sourced?.imageUrl ?? found.imageUrl,
				description: description ?? sourced?.description ?? null,
				// Someone may have added it to the catalogue while the source answered.
				sku:
					reference.sku ??
					(sku && !(await references.bySku(sku)) ? sku : null),
			});
			if (sku && sourced) {
				await references.keepBarcodes(sku, sourced.barcodes);
				await references.keepPrice(
					sku,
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
