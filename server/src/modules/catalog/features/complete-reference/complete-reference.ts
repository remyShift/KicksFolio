import type { Reference } from '@/modules/catalog/domain/reference';
import type { FoundReference } from '@/modules/catalog/domain/reference-search';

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

/** `whole` is null after a search by name, which knows less. */
type Answer = { found: FoundReference; whole: SourcedReference | null };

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
			const answer = await find(accountId, reference);
			if (answer) await fill(accountId, reference, answer);
		} catch (error) {
			// Nobody knows yet: the next wish asks again.
			await references.releasePictureSearch(referenceId);
			throw error;
		}
	}

	async function find(
		accountId: string,
		reference: Reference
	): Promise<Answer | null> {
		if (!(await maySearch(accountId))) {
			throw new BusinessError('limit_reached', 'No more search today.');
		}
		if (reference.sku) {
			const whole = await source.bySku(reference.sku);
			return whole && { found: whole, whole };
		}
		const found = surelyTheSame(
			reference,
			await source.byName(nameToSearch(reference))
		);
		return found && { found, whole: null };
	}

	async function fill(
		accountId: string,
		reference: Reference,
		{ found, whole }: Answer
	) {
		const known =
			found.sku === null ? null : await references.bySku(found.sku);
		const newSku = known ? null : found.sku;
		const sku = reference.sku ?? newSku;
		const description =
			reference.description ?? known?.description ?? found.description;
		const sourced =
			whole ?? (await readMissing(accountId, { sku, description }));

		await references.complete(reference.id, {
			imageUrl: sourced?.imageUrl ?? found.imageUrl,
			description: description ?? sourced?.description ?? null,
			sku: reference.sku ?? (await ifStillFree(newSku)),
		});
		if (sku && sourced) await keepFacts(sku, sourced);
	}

	/** A search by name gives neither the description, nor the price, nor the barcodes. */
	async function readMissing(
		accountId: string,
		{ sku, description }: Pick<Reference, 'sku' | 'description'>
	): Promise<SourcedReference | null> {
		if (!sku || description) return null;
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

	/** Someone may have added it to the catalogue while the source answered. */
	const ifStillFree = async (sku: string | null) =>
		sku && !(await references.bySku(sku)) ? sku : null;

	async function keepFacts(
		sku: string,
		{ barcodes, estimatedValue }: SourcedReference
	) {
		await references.keepBarcodes(sku, barcodes);
		await references.keepPrice(sku, freshPrice(estimatedValue));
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
