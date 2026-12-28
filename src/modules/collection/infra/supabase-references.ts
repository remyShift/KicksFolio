import type { SupabaseClient } from '@supabase/supabase-js';

import {
	isSameModel,
	type Reference,
} from '@/modules/catalog/domain/reference';

import type { NewReference } from '../domain/new-item';
import type { ReadPicture } from './read-picture';
import { upload } from './supabase-pictures';

const OTHER_BRAND_ID = 10;

export const SNEAKER_COLUMNS =
	'id, model, sku, gender, description, image, brands (id, name)';

export type SneakerRow = {
	id: string;
	model: string | null;
	sku: string | null;
	gender: string | null;
	description: string | null;
	image: { uri?: string } | null;
	brands: { id: number; name: string } | null;
};

export function toReference(row: SneakerRow): Reference {
	return {
		id: row.id,
		brand: row.brands,
		model: row.model ?? '',
		sku: row.sku || null,
		gender:
			row.gender === 'men' || row.gender === 'women' ? row.gender : null,
		description: row.description || null,
		imageUrl: row.image?.uri || null,
	};
}

type Match = { id: string; image: SneakerRow['image'] };

/** The same SKU, or else the same model of the brand. */
async function findMatch(
	supabase: SupabaseClient,
	{ sku, brand, gender, model }: NewReference
): Promise<Match | null> {
	if (sku) {
		const { data, error } = await supabase
			.from('sneakers')
			.select('id, image')
			.eq('sku', sku)
			.limit(1);

		if (error) throw error;
		if (data[0]) return data[0];
	}

	const { data, error } = await supabase
		.from('sneakers')
		.select('id, image, model')
		.eq('brand_id', brand?.id ?? OTHER_BRAND_ID)
		.eq('gender', gender);

	if (error) throw error;
	return data.find((row) => isSameModel(row.model ?? '', model)) ?? null;
}

async function create(
	supabase: SupabaseClient,
	{ sku, brand, gender, model, description }: NewReference
): Promise<Match> {
	const { data, error } = await supabase
		.from('sneakers')
		.insert({
			brand_id: brand?.id ?? OTHER_BRAND_ID,
			model,
			gender,
			sku,
			description,
			image: null,
		})
		.select('id, image')
		.single();

	if (error) throw error;
	return data;
}

/** Gives the id of the reference, with its picture saved if it had none. */
export async function findOrCreateReference(
	supabase: SupabaseClient,
	readPicture: ReadPicture,
	reference: NewReference
): Promise<string> {
	const { id, image } =
		(await findMatch(supabase, reference)) ??
		(await create(supabase, reference));

	if (!image && reference.imageUrl) {
		const picture = await upload(supabase, {
			bucket: 'sneakers-reference',
			path: `${id}/image_${Date.now()}.jpg`,
			content: await readPicture(reference.imageUrl),
		});
		const { error } = await supabase
			.from('sneakers')
			.update({ image: picture })
			.eq('id', id);

		if (error) throw error;
	}

	return id;
}
