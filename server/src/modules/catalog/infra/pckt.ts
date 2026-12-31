import { setTimeout as sleep } from 'node:timers/promises';
import { z } from 'zod';

import { findBrand, modelFromTitle } from '@/modules/catalog/domain/brand';
import {
	type FoundReference,
	normalizeSku,
} from '@/modules/catalog/domain/reference-search';

import { BusinessError } from '../../../kernel/business-error';
import { normalizeBarcode } from '../domain/barcode';
import { MAX_LENGTH } from '../domain/references';
import {
	searchesUsedUp,
	searchUnavailable,
	type SneakerCalls,
	type SourcedReference,
	type Wanted,
} from '../domain/sneaker-source';

const text = z.string().trim().nullish().catch(null);
const picture = z
	.url({ protocol: /^https$/ })
	.nullish()
	.catch(null);

/** Nothing says that a field is always there: one with another shape counts as missing. */
const resultSchema = z.object({
	title: text,
	brand: text,
	sku: z.string().trim().max(MAX_LENGTH.sku).nullish().catch(null),
	image_url: picture,
});

/** A whole sneaker, on the route that keeps the shape of KicksDB. */
const sneakerSchema = resultSchema.omit({ image_url: true }).extend({
	image: picture,
	gallery: z.array(picture).nullish().catch(null),
	gender: z.enum(['men', 'women']).nullish().catch(null),
	description: text,
	avg_price: z.number().positive().nullish().catch(null),
	/** One for each size. */
	variants: z
		.array(
			z.object({
				identifiers: z
					.array(z.object({ identifier: text }).nullish().catch(null))
					.nullish()
					.catch(null),
			})
		)
		.nullish()
		.catch(null),
});

type Result = z.output<typeof resultSchema>;
type Sneaker = z.output<typeof sneakerSchema>;

/** What the titles of StockX say of a model for women. */
const isForWomen = (title: string) => /\(women['‘’]?s\)/i.test(title);

const API = 'https://api.pckt.sh/v1';

const SEARCHES_USED_UP = 426;
const TOO_MANY_REQUESTS = 429;

/** The free plan gives one call a second, for everyone at once. */
const ONE_SECOND = 1_100;

/** The most that one answer holds. */
const LARGEST_ANSWER = '100';

/** https://api.pckt.sh/openapi.json */
export function createPckt(
	apiKey: string,
	{ url = API, pause = ONE_SECOND } = {}
): SneakerCalls {
	async function ask(
		path: string,
		parameters: Record<string, string>,
		signal: AbortSignal
	): Promise<unknown> {
		for (;;) {
			const response = await fetch(
				`${url}/${path}?${new URLSearchParams(parameters)}`,
				{ headers: { authorization: `Bearer ${apiKey}` }, signal }
			);
			if (response.ok) return response.json();
			if (response.status === SEARCHES_USED_UP) throw searchesUsedUp();
			if (response.status !== TOO_MANY_REQUESTS) {
				throw new Error(`pckt.sh answered ${response.status}`);
			}
			// Someone else took the call of this second.
			await sleep(pause, undefined, { signal });
		}
	}

	async function find(
		wanted: Wanted[]
	): Promise<(SourcedReference | null)[]> {
		// The only route that gives whole sneakers in a search. See ADR 0029.
		const { data } = z.object({ data: z.array(sneakerSchema) }).parse(
			await ask(
				'kdb/stockx/products',
				{
					filters: filtersFor(wanted),
					limit: LARGEST_ANSWER,
					'display[variants]': 'true',
					'display[identifiers]': 'true',
				},
				AbortSignal.timeout(10_000)
			)
		);
		const sneakers = data.map(toSourcedReference);
		return wanted.map(
			(one) => sneakers.find((sneaker) => isWanted(sneaker, one)) ?? null
		);
	}

	async function findByName(name: string): Promise<FoundReference[]> {
		// Someone waits for their wish to be saved, not for a search.
		const signal = AbortSignal.timeout(4_000);
		return z
			.array(resultSchema)
			.parse(await ask('catalog/stockx/search', { query: name }, signal))
			.map(toFoundReference);
	}

	return {
		find: (wanted) => orUnavailable(find(wanted)),
		byName: (name) => orUnavailable(findByName(name)),
	};
}

function filtersFor(wanted: Wanted[]): string {
	const skus = wanted.flatMap((one) => ('sku' in one ? one.sku : []));
	const barcodes = wanted.flatMap((one) =>
		'barcode' in one ? waysToWrite(one.barcode) : []
	);
	return [
		...(skus.length ? [`sku IN ${JSON.stringify(skus)}`] : []),
		...(barcodes.length ? [`barcodes IN ${JSON.stringify(barcodes)}`] : []),
	].join(' OR ');
}

function isWanted(sneaker: SourcedReference, wanted: Wanted): boolean {
	if ('sku' in wanted) return sneaker.sku === normalizeSku(wanted.sku);
	const barcode = normalizeBarcode(wanted.barcode);
	return sneaker.barcodes.some((one) => normalizeBarcode(one) === barcode);
}

/** A camera may read a UPC of 12 digits as an EAN of 13, with a zero in front. */
function waysToWrite(barcode: string): string[] {
	const digits = normalizeBarcode(barcode);
	const padded = [12, 13, 14].map((length) => digits.padStart(length, '0'));
	return [...new Set([barcode, ...padded])];
}

function toSourcedReference(sneaker: Sneaker): SourcedReference {
	return {
		...toFoundReference({ ...sneaker, image_url: sneaker.image }),
		gender: sneaker.gender ?? null,
		description:
			sneaker.description?.slice(0, MAX_LENGTH.description) || null,
		imageUrl: larger(sneaker.gallery?.[0] ?? sneaker.image ?? null),
		estimatedValue: sneaker.avg_price ?? null,
		barcodes: (sneaker.variants ?? [])
			.flatMap((variant) => variant.identifiers ?? [])
			.flatMap((one) => one?.identifier ?? []),
	};
}

/** A search by name says neither the description nor the price. */
function toFoundReference(result: Result): FoundReference {
	const brand = findBrand(result.brand ?? '');

	return {
		brand,
		model: modelFromTitle(result.title ?? '', brand)
			.slice(0, MAX_LENGTH.model)
			.trim(),
		sku: normalizeSku(result.sku ?? '') || null,
		gender: isForWomen(result.title ?? '') ? 'women' : null,
		description: null,
		imageUrl: larger(result.image_url ?? null),
		estimatedValue: null,
	};
}

/** StockX makes its pictures at the size asked, and the source often gives a thumbnail. */
function larger(picture: string | null): string | null {
	if (!picture?.startsWith('https://images.stockx.com/')) return picture;
	return picture
		.replace(/([?&]w=)\d+/, (_, width) => `${width}700`)
		.replace(/([?&]h=)\d+/, (_, height) => `${height}500`);
}

async function orUnavailable<T>(answer: Promise<T>): Promise<T> {
	try {
		return await answer;
	} catch (error) {
		if (error instanceof BusinessError) throw error;
		console.error(error);
		throw searchUnavailable();
	}
}
