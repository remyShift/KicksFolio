import { BRANDS } from '@/modules/catalog/domain/brand';
import type { Reference } from '@/modules/catalog/domain/reference';

import { BusinessError } from '../../../kernel/business-error';
import { normalizeBarcode, toBarcodes } from '../domain/barcode';
import type { Price } from '../domain/price';
import {
	type NewReference,
	OTHER_BRAND_ID,
	type References,
} from '../domain/references';

const OTHER_BRAND = { id: OTHER_BRAND_ID, name: 'Other' };

/** For tests. */
export function createMemoryReferences(
	known: Reference[] = []
): References & { byId(id: string): Reference | undefined } {
	const all = [...known];
	const searched = new Set<string>();
	/** The id of the reference of each. */
	const byBarcode = new Map<string, string>();
	const prices = new Map<string, Price>();
	const wantedSince = new Map<string, Date>();
	const bySku = (sku: string) =>
		all.find((reference) => reference.sku === sku) ?? null;

	function insert({
		brandId,
		...reference
	}: Omit<NewReference, 'sku'> & { sku: string | null }) {
		const brand = [...BRANDS, OTHER_BRAND].find(({ id }) => id === brandId);
		if (!brand) throw new BusinessError('invalid', 'Unknown brand.');
		const id = crypto.randomUUID();
		all.push({ id, brand, ...reference });
		return id;
	}

	return {
		byId: (id) => all.find((reference) => reference.id === id),
		bySku: async (sku) => bySku(sku),

		async byBarcode(barcode) {
			const known = byBarcode.get(normalizeBarcode(barcode));
			return all.find(({ id }) => id === known) ?? null;
		},
		async add(reference) {
			if (!bySku(reference.sku)) insert(reference);
		},
		async keepBarcodes(sku, barcodes) {
			const reference = bySku(sku);
			if (!reference) return;
			for (const barcode of toBarcodes(barcodes)) {
				if (!byBarcode.has(barcode)) {
					byBarcode.set(barcode, reference.id);
				}
			}
		},

		priceOf: async (sku) => prices.get(sku) ?? null,

		async keepPrice(sku, { value, askAgainAt }) {
			if (!bySku(sku)) return;
			const last = prices.get(sku)?.value ?? null;
			prices.set(sku, { value: value ?? last, askAgainAt });
			wantedSince.delete(sku);
		},

		async wantPrice(sku) {
			if (bySku(sku) && !wantedSince.has(sku)) {
				wantedSince.set(sku, new Date());
			}
		},

		wantedPrices: async (count) =>
			[...wantedSince]
				.map(([sku, since]) => ({ sku, since }))
				.slice(0, count),

		async takeWantedPrices(count) {
			const taken = [...wantedSince.keys()].slice(0, count);
			for (const sku of taken) wantedSince.delete(sku);
			return taken;
		},

		claimModels: async (brandId, gender) =>
			all
				.filter(
					(reference) =>
						reference.brand?.id === brandId &&
						reference.gender === gender
				)
				.map(({ id, model }) => ({ id, model })),
		describe: async (reference) =>
			insert({ ...reference, sku: null, imageUrl: null }),
		async claimPictureSearch(referenceId) {
			const reference = all.find(({ id }) => id === referenceId);
			if (!reference || reference.imageUrl || searched.has(referenceId)) {
				return null;
			}
			searched.add(referenceId);
			return reference;
		},
		async releasePictureSearch(referenceId) {
			searched.delete(referenceId);
		},
		async complete(referenceId, missing) {
			const index = all.findIndex(({ id }) => id === referenceId);
			all[index] = { ...all[index]!, ...missing };
		},
	};
}
