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
	type SneakerSource,
	type SourcedReference,
} from '../domain/sneaker-source';

const text = z.string().trim().nullish().catch(null);
const picture = z
	.url({ protocol: /^https$/ })
	.nullish()
	.catch(null);

/** Nothing says that a field is always there: one with another shape counts as missing. */
const sneakerSchema = z.object({
	id: z.string(),
	title: text,
	brand: text,
	sku: z.string().trim().max(MAX_LENGTH.sku).nullish().catch(null),
	image_url: picture,
	// Only when a single sneaker is read, not in a search.
	gender: z.enum(['men', 'women']).nullish().catch(null),
	description: text,
	gallery: z.array(picture).nullish().catch(null),
	avg_price: z.number().positive().nullish().catch(null),
	/** One for each size. */
	variants: z
		.array(
			z.object({
				barcodes: z
					.array(z.object({ identifier: text }).nullish().catch(null))
					.nullish()
					.catch(null),
			})
		)
		.nullish()
		.catch(null),
});

type Sneaker = z.output<typeof sneakerSchema>;

/** What the titles of StockX say of a model for women. */
const isForWomen = (title: string) => /\(women['‘’]?s\)/i.test(title);

const CACHED_STOCKX = 'https://api.pckt.sh/v1/catalog/stockx';

const NOT_FOUND = 404;
const SEARCHES_USED_UP = 426;
const TOO_MANY_REQUESTS = 429;

/** The free plan gives one call a second, for everyone at once. */
const ONE_SECOND = 1_100;

/** https://pckt.sh/docs/catalog/stockx */
export function createPckt(
	apiKey: string,
	{ url = CACHED_STOCKX, pause = ONE_SECOND } = {}
): SneakerSource {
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
			if (response.status === NOT_FOUND) return null;
			if (response.ok) return response.json();
			if (response.status === SEARCHES_USED_UP) throw searchesUsedUp();
			if (response.status !== TOO_MANY_REQUESTS) {
				throw new Error(`pckt.sh answered ${response.status}`);
			}
			// Someone else took the call of this second.
			await sleep(pause, undefined, { signal });
		}
	}

	const search = async (
		parameters: { filter: string } | { query: string },
		signal: AbortSignal
	) =>
		z
			.array(sneakerSchema)
			.nullable()
			.parse(await ask('search', parameters, signal)) ?? [];

	async function findFirst(
		field: 'sku' | 'barcodes',
		values: string[]
	): Promise<SourcedReference | null> {
		const signal = AbortSignal.timeout(10_000);
		const filter = `${field} IN ${JSON.stringify(values)}`;
		const [first] = await search({ filter }, signal);
		if (!first) return null;

		await sleep(pause, undefined, { signal });
		const sneaker = sneakerSchema
			.nullable()
			.parse(await ask('product', { id: first.id }, signal));
		if (!sneaker) return null;
		const barcodes = (sneaker.variants ?? [])
			.flatMap((variant) => variant.barcodes ?? [])
			.flatMap((barcode) => barcode?.identifier ?? []);
		return { ...toFoundReference(sneaker), barcodes };
	}

	async function findByName(name: string): Promise<FoundReference[]> {
		// Someone waits for their wish to be saved, not for a search.
		const sneakers = await search(
			{ query: name },
			AbortSignal.timeout(4_000)
		);
		return sneakers.map((sneaker) => ({
			...toFoundReference(sneaker),
			gender: isForWomen(sneaker.title ?? '') ? 'women' : null,
		}));
	}

	return {
		bySku: (sku) => orUnavailable(findFirst('sku', [sku])),
		byBarcode: (barcode) =>
			orUnavailable(findFirst('barcodes', waysToWrite(barcode))),
		byName: (name) => orUnavailable(findByName(name)),
	};
}

/** A camera may read a UPC of 12 digits as an EAN of 13, with a zero in front. */
function waysToWrite(barcode: string): string[] {
	const digits = normalizeBarcode(barcode);
	const padded = [12, 13, 14].map((length) => digits.padStart(length, '0'));
	return [...new Set([barcode, ...padded])];
}

function toFoundReference(sneaker: Sneaker): FoundReference {
	const brand = findBrand(sneaker.brand ?? '');

	return {
		brand,
		model: modelFromTitle(sneaker.title ?? '', brand)
			.slice(0, MAX_LENGTH.model)
			.trim(),
		sku: normalizeSku(sneaker.sku ?? '') || null,
		gender: sneaker.gender ?? null,
		description:
			sneaker.description?.slice(0, MAX_LENGTH.description) || null,
		imageUrl: larger(sneaker.gallery?.[0] ?? sneaker.image_url ?? null),
		estimatedValue: sneaker.avg_price ?? null,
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
