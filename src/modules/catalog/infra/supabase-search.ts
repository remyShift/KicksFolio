import { FunctionsHttpError, type SupabaseClient } from '@supabase/supabase-js';

import { type Brand, findBrand, modelFromTitle } from '../domain/brand';
import type {
	FoundReference,
	ReferenceSearch,
} from '../domain/reference-search';

const OTHER_BRAND_ID = 10;

type SneakerRow = {
	model: string;
	sku: string | null;
	gender: string | null;
	description: string | null;
	image: { uri?: string } | null;
	brands: Brand | null;
};

/** What the lookup functions relay from KicksDB. No field is guaranteed. */
type LookupResult = {
	title?: string;
	brand?: string;
	sku?: string;
	gender?: string;
	description?: string;
	image?: string;
	gallery?: string[];
	avg_price?: number;
};

const toGender = (gender: string | null | undefined) =>
	gender === 'men' || gender === 'women' ? gender : null;

function fromRow(row: SneakerRow): FoundReference {
	return {
		brand: row.brands,
		model: row.model,
		sku: row.sku || null,
		gender: toGender(row.gender),
		description: row.description || null,
		imageUrl: row.image?.uri || null,
		estimatedValue: null,
	};
}

function fromLookup(result: LookupResult): FoundReference {
	const brand = findBrand(result.brand ?? '');

	return {
		brand,
		model: modelFromTitle(result.title ?? '', brand),
		sku: result.sku?.toUpperCase() || null,
		gender: toGender(result.gender),
		description: result.description || null,
		imageUrl: result.gallery?.[0] || result.image || null,
		estimatedValue: result.avg_price || null,
	};
}

/** The functions answer 400 to everything, with the status of KicksDB in the text. */
async function isNotFound(error: unknown): Promise<boolean> {
	if (!(error instanceof FunctionsHttpError)) return false;
	const body = await error.context.json().catch(() => null);
	return String(body?.error).startsWith('KicksDB returned 404');
}

export function createSupabaseSearch(
	supabase: SupabaseClient
): ReferenceSearch {
	async function lookUp(
		name: 'sku-lookup' | 'barcode-lookup',
		body: Record<string, string>
	): Promise<LookupResult | null> {
		const { data, error } = await supabase.functions.invoke<{
			data?: LookupResult[];
		}>(name, { body });

		if (await isNotFound(error)) return null;
		if (error) throw error;
		return data?.data?.[0] ?? null;
	}

	/** So that the next search for this SKU stays in our catalogue. */
	async function save(result: LookupResult) {
		const { brand, model, sku, gender, description } = fromLookup(result);
		// The table needs a gender. Without one, the reference is saved with the
		// item, once its owner said if it is for men or for women.
		if (!model || !gender) return;

		// The search has its answer: a failure here changes nothing for the user.
		await supabase.from('sneakers').insert({
			brand_id: brand?.id ?? OTHER_BRAND_ID,
			model,
			gender,
			sku,
			description,
			image: result.image
				? { id: sku ?? model, uri: result.image }
				: null,
		});
	}

	return {
		async bySku(sku) {
			const { data: rows, error } = await supabase
				.from('sneakers')
				.select(
					'model, sku, gender, description, image, brands (id, name)'
				)
				.eq('sku', sku)
				.limit(1)
				.overrideTypes<SneakerRow[], { merge: false }>();

			if (error) throw error;
			if (rows[0]) return fromRow(rows[0]);

			const result = await lookUp('sku-lookup', { sku });
			if (!result) return null;

			await save(result);
			return fromLookup(result);
		},

		async byBarcode(barcode) {
			const result = await lookUp('barcode-lookup', { barcode });
			return result && fromLookup(result);
		},
	};
}
