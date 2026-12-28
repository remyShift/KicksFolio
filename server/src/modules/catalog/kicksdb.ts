import { z } from 'zod';

import { findBrand, modelFromTitle } from '@/modules/catalog/domain/brand';
import {
	type FoundReference,
	normalizeSku,
} from '@/modules/catalog/domain/reference-search';

import { BusinessError } from '../../kernel/business-error';
import { MAX_LENGTH } from './reference';

export type KicksDb = {
	/** Both give null when nothing matches. */
	bySku(sku: string): Promise<FoundReference | null>;
	byBarcode(barcode: string): Promise<FoundReference | null>;
	/** What looks like this name, the closest first. */
	byName(name: string): Promise<FoundReference[]>;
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
			sku: z.string().trim().max(MAX_LENGTH.sku).nullish().catch(null),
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
		model: modelFromTitle(result.title ?? '', brand)
			.slice(0, MAX_LENGTH.model)
			.trim(),
		sku: normalizeSku(result.sku ?? '') || null,
		gender: result.gender ?? null,
		description:
			result.description?.slice(0, MAX_LENGTH.description) || null,
		imageUrl: result.gallery?.[0] ?? result.image ?? null,
		estimatedValue: result.avg_price ?? null,
	};
}

const STOCKX_PRODUCTS = 'https://api.kicks.dev/v3/stockx/products';

export function createKicksDb(apiKey: string, url = STOCKX_PRODUCTS): KicksDb {
	async function find(
		parameter: 'filters' | 'query',
		value: string,
		patience: number
	): Promise<FoundReference[]> {
		try {
			const response = await fetch(
				`${url}?${parameter}=${encodeURIComponent(value)}`,
				{
					headers: { authorization: `Bearer ${apiKey}` },
					signal: AbortSignal.timeout(patience),
				}
			);
			if (response.status === 404) return [];
			if (!response.ok) {
				throw new Error(`KicksDB answered ${response.status}`);
			}
			const { data } = answerSchema.parse(await response.json());
			return data.map(toFoundReference);
		} catch (error) {
			console.error(error);
			throw unavailable();
		}
	}

	const findFirst = async (filter: string) =>
		(await find('filters', filter, 10_000))[0] ?? null;

	// A value in quotes can hold a space, and matches in any case.
	return {
		bySku: (sku) => findFirst(`sku = "${sku}"`),
		byBarcode: (barcode) => findFirst(`barcodes IN ["${barcode}"]`),
		// Someone waits for their wish to be saved, not for a search.
		byName: (name) => find('query', name, 4_000),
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
	byName: async () => {
		throw unavailable();
	},
};

export function unavailable() {
	return new BusinessError(
		'search_unavailable',
		'The search does not answer. Try again later.'
	);
}
