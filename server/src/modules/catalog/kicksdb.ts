import { z } from 'zod';

import { findBrand, modelFromTitle } from '@/modules/catalog/domain/brand';
import {
	type FoundReference,
	normalizeSku,
} from '@/modules/catalog/domain/reference-search';

import { HttpError } from '../../http/errors';

export type KicksDb = {
	/** Both give null when nothing matches. */
	bySku(sku: string): Promise<FoundReference | null>;
	byBarcode(barcode: string): Promise<FoundReference | null>;
};

const text = z.string().trim().nullish().catch(null);
const picture = z
	.url({ protocol: /^https$/ })
	.nullish()
	.catch(null);

/** KicksDB guarantees no field: one with another shape counts as missing. */
const answerSchema = z.object({
	data: z.array(
		z.object({
			title: text,
			brand: text,
			sku: text,
			gender: z.enum(['men', 'women']).nullish().catch(null),
			description: text,
			image: picture,
			gallery: z.array(picture).nullish().catch(null),
			avg_price: z.number().positive().nullish().catch(null),
		})
	),
});

type Result = z.output<typeof answerSchema>['data'][number];

function toFoundReference(result: Result): FoundReference {
	const brand = findBrand(result.brand ?? '');

	return {
		brand,
		model: modelFromTitle(result.title ?? '', brand),
		sku: normalizeSku(result.sku ?? '') || null,
		gender: result.gender ?? null,
		description: result.description || null,
		imageUrl: result.gallery?.[0] ?? result.image ?? null,
		estimatedValue: result.avg_price ?? null,
	};
}

const STOCKX_PRODUCTS = 'https://api.kicks.dev/v3/stockx/products';

export function createKicksDb(apiKey: string, url = STOCKX_PRODUCTS): KicksDb {
	async function findFirst(filter: string) {
		try {
			const response = await fetch(
				`${url}?filters=${encodeURIComponent(filter)}`,
				{
					headers: { authorization: `Bearer ${apiKey}` },
					signal: AbortSignal.timeout(10_000),
				}
			);
			if (response.status === 404) return null;
			if (!response.ok) {
				throw new Error(`KicksDB answered ${response.status}`);
			}
			const { data } = answerSchema.parse(await response.json());
			return data[0] ? toFoundReference(data[0]) : null;
		} catch (error) {
			console.error(error);
			throw unavailable();
		}
	}

	// A value in quotes can hold a space, and matches in any case.
	return {
		bySku: (sku) => findFirst(`sku = "${sku}"`),
		byBarcode: (barcode) => findFirst(`barcodes IN ["${barcode}"]`),
	};
}

/** Without a key, only the sneakers already in the catalogue are found. */
export const noKicksDb: KicksDb = {
	bySku: async () => {
		throw unavailable();
	},
	byBarcode: async () => {
		throw unavailable();
	},
};

function unavailable() {
	return new HttpError(
		'search_unavailable',
		'The search does not answer. Try again later.'
	);
}
